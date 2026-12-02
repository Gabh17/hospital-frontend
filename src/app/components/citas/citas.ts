import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { CitaService } from '../../services/citas';
import { PacienteService } from '../../services/pacientes';
import { DoctorService } from '../../services/doctores';
import { fechaISO, hrefDe, idDe, listaDe } from '../../utils/hal';
import { abrirConfirmacion } from '../../shared/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-citas',
  standalone: true,
  imports: [
    FormsModule, CommonModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatDatepickerModule,
    MatButtonModule, MatIconModule, MatTableModule, MatTooltipModule, MatProgressBarModule
  ],
  templateUrl: './citas.html',
  styleUrl: './citas.css'
})
export class CitasComponent implements OnInit {
  private http = inject(HttpClient);
  private snack = inject(MatSnackBar);
  private dialog = inject(MatDialog);

  listaCitas = signal<any[]>([]);
  listaPacientes = signal<any[]>([]);
  listaDoctores = signal<any[]>([]);
  cargando = signal(false);

  columnas = ['fecha', 'paciente', 'doctor', 'motivo', 'estado', 'acciones'];
  duraciones = [15, 30, 45, 60, 90];
  hoy = new Date();

  // En el formulario la fecha y la hora van separadas; al guardar se juntan en fecha_hora
  cita: any = this.citaVacia();

  constructor(
    private citaService: CitaService,
    private pacienteService: PacienteService,
    private doctorService: DoctorService
  ) {}

  ngOnInit() {
    this.cargarDatos();
  }

  citaVacia() {
    return { fecha: null, hora: '', duracion_minutos: 30, motivo_consulta: '', paciente: '', doctor: '' };
  }

  cargarDatos() {
    this.cargarCitas();
    this.pacienteService.obtenerTodos().subscribe({
      next: (res: any) => this.listaPacientes.set(listaDe(res, 'pacientes')),
      error: () => {}
    });
    this.doctorService.obtenerTodos().subscribe({
      next: (res: any) => this.listaDoctores.set(listaDe(res, 'doctores', 'doctors')),
      error: () => {}
    });
  }

  /** Solo recarga las citas (después de agendar no hace falta volver a pedir pacientes y doctores) */
  cargarCitas() {
    this.cargando.set(true);
    this.citaService.obtenerTodas().subscribe({
      next: (res: any) => {
        const citas = listaDe(res, 'citas');
        this.cargando.set(false);

        // Con la proyección del backend (CitaDetalle) el paciente y el doctor ya vienen
        // dentro de cada cita: se muestran en una sola petición.
        if (citas.every(c => typeof c.paciente === 'object' && c.paciente)) {
          this.listaCitas.set(citas.map(c => this.conNombres(c, c.paciente, c.doctor)));
        } else {
          this.listaCitas.set(citas);
          this.resolverNombres(citas);
        }
      },
      error: () => {
        this.cargando.set(false);
        this.aviso('No se pudo conectar con el servidor', true);
      }
    });
  }

  private conNombres(c: any, paciente: any, doctor: any) {
    return {
      ...c,
      pacienteNombre: paciente ? `${paciente.nombre} ${paciente.apellido}` : '—',
      doctorNombre: doctor ? `${doctor.nombre} ${doctor.apellido}` : '—',
      doctorEspecialidad: doctor?.especialidad ?? ''
    };
  }

  /** Plan B (si el backend no trae la proyección): pedir paciente y doctor por cada cita. */
  private resolverNombres(citas: any[]) {
    if (citas.length === 0) return;
    const pedir = (url?: string) =>
      url ? this.http.get<any>(url).pipe(catchError(() => of(null))) : of(null);

    forkJoin(
      citas.map(c => forkJoin({ paciente: pedir(c._links?.paciente?.href), doctor: pedir(c._links?.doctor?.href) }))
    ).subscribe(rel => {
      this.listaCitas.set(citas.map((c, i) => this.conNombres(c, rel[i].paciente, rel[i].doctor)));
    });
  }

  agregar(form: NgForm) {
    if (form.invalid) return;
    // Formato que espera la entidad Cita:
    //  - paciente / doctor: la URL del recurso (así se relacionan en Spring Data REST)
    //  - fecha_hora: LocalDateTime 'yyyy-MM-ddTHH:mm:ss'
    const datos = {
      paciente: this.cita.paciente,
      doctor: this.cita.doctor,
      fecha_hora: `${fechaISO(this.cita.fecha)}T${this.cita.hora}:00`,
      duracion_minutos: this.cita.duracion_minutos,
      motivo_consulta: this.cita.motivo_consulta,
      estado: 'programada'
    };

    const paciente = this.listaPacientes().find(p => hrefDe(p) === datos.paciente);
    const doctor = this.listaDoctores().find(d => hrefDe(d) === datos.doctor);

    abrirConfirmacion(this.dialog, {
      titulo: 'Agendar cita',
      mensaje: 'Revisa los datos de la cita antes de confirmar.',
      icono: 'event_available',
      textoConfirmar: 'Agendar',
      detalle: [
        { etiqueta: 'Paciente', valor: paciente ? `${paciente.nombre} ${paciente.apellido}` : '' },
        { etiqueta: 'Doctor', valor: doctor ? `Dr(a). ${doctor.nombre} ${doctor.apellido}` : '' },
        { etiqueta: 'Fecha', valor: `${this.cita.fecha.toLocaleDateString('es-MX')} a las ${this.cita.hora}` },
        { etiqueta: 'Duración', valor: `${datos.duracion_minutos} minutos` },
        { etiqueta: 'Motivo', valor: datos.motivo_consulta }
      ],
      accion: () => this.citaService.guardar(datos),
      mensajeError: 'No se pudo agendar la cita.'
    }).subscribe(ok => {
      if (!ok) return;
      this.aviso('Cita agendada');
      this.cargarCitas();
      this.cita = this.citaVacia();
      form.resetForm(this.cita);
    });
  }

  borrar(item: any) {
    abrirConfirmacion(this.dialog, {
      titulo: 'Eliminar cita',
      mensaje: '¿Seguro que quieres cancelar y eliminar esta cita? Esta acción no se puede deshacer.',
      tipo: 'peligro',
      textoConfirmar: 'Eliminar',
      detalle: [
        { etiqueta: 'Paciente', valor: item.pacienteNombre },
        { etiqueta: 'Doctor', valor: item.doctorNombre },
        { etiqueta: 'Motivo', valor: item.motivo_consulta }
      ],
      accion: () => this.citaService.eliminar(idDe(item)),
      mensajeError: 'No se pudo eliminar la cita.'
    }).subscribe(ok => {
      if (!ok) return;
      // Se quita de la tabla al instante, sin volver a pedir toda la lista
      this.listaCitas.update(lista => lista.filter(x => x !== item));
      this.aviso('Cita eliminada');
    });
  }

  // Para usar en el template
  href = hrefDe;

  private aviso(msg: string, error = false) {
    this.snack.open(msg, 'OK', { duration: 3000, panelClass: error ? 'snack-error' : 'snack-ok' });
  }
}
