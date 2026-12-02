import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { CommonModule } from '@angular/common';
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
import { PacienteService } from '../../services/pacientes';
import { fechaISO, idDe, listaDe } from '../../utils/hal';
import { abrirConfirmacion } from '../../shared/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-pacientes',
  standalone: true,
  imports: [
    FormsModule, CommonModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatDatepickerModule,
    MatButtonModule, MatIconModule, MatTableModule, MatTooltipModule, MatProgressBarModule
  ],
  templateUrl: './pacientes.html',
  styleUrl: './pacientes.css'
})
export class PacientesComponent implements OnInit {
  private snack = inject(MatSnackBar);
  private dialog = inject(MatDialog);

  listaPacientes = signal<any[]>([]);
  cargando = signal(false);
  columnas = ['nombre', 'nacimiento', 'genero', 'contacto', 'direccion', 'acciones'];
  generos = ['Femenino', 'Masculino', 'Otro'];
  hoy = new Date();

  paciente: any = this.pacienteVacio();

  constructor(private pacienteService: PacienteService) {}

  ngOnInit() {
    this.cargarDatos();
  }

  // Muestra los registros viejos de forma uniforme ('mujer', 'femenino' -> 'Femenino')
  generoTexto(valor: string | null | undefined): string {
    const v = (valor ?? '').trim().toLowerCase();
    if (!v) return '';
    if (['femenino', 'mujer', 'f'].includes(v)) return 'Femenino';
    if (['masculino', 'hombre', 'm'].includes(v)) return 'Masculino';
    return 'Otro';
  }

  pacienteVacio() {
    return { nombre: '', apellido: '', fecha_nacimiento: null, genero: '', telefono: '', correo: '', direccion: '' };
  }

  cargarDatos() {
    this.cargando.set(true);
    this.pacienteService.obtenerTodos().subscribe({
      next: (res: any) => {
        this.listaPacientes.set(listaDe(res, 'pacientes'));
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.aviso('No se pudo conectar con el servidor', true);
      }
    });
  }

  agregar(form: NgForm) {
    if (form.invalid) return;
    // El datepicker da un Date; Java (LocalDate) espera 'yyyy-MM-dd'
    const datos = { ...this.paciente, fecha_nacimiento: fechaISO(this.paciente.fecha_nacimiento) };
    abrirConfirmacion(this.dialog, {
      titulo: 'Guardar paciente',
      mensaje: 'Revisa que los datos sean correctos.',
      icono: 'person_add',
      textoConfirmar: 'Guardar',
      detalle: [
        { etiqueta: 'Nombre', valor: `${datos.nombre} ${datos.apellido}` },
        { etiqueta: 'Nacimiento', valor: this.paciente.fecha_nacimiento.toLocaleDateString('es-MX') },
        { etiqueta: 'Género', valor: datos.genero },
        { etiqueta: 'Teléfono', valor: datos.telefono }
      ],
      accion: () => this.pacienteService.guardar(datos),
      mensajeError: 'No se pudo guardar. ¿El correo ya existe?'
    }).subscribe(ok => {
      if (!ok) return;
      this.aviso('Paciente guardado');
      this.cargarDatos();
      this.paciente = this.pacienteVacio();
      form.resetForm(this.paciente);
    });
  }

  borrar(item: any) {
    abrirConfirmacion(this.dialog, {
      titulo: 'Eliminar paciente',
      mensaje: `¿Seguro que quieres eliminar a ${item.nombre} ${item.apellido}? Esta acción no se puede deshacer.`,
      tipo: 'peligro',
      textoConfirmar: 'Eliminar',
      accion: () => this.pacienteService.eliminar(idDe(item)),
      mensajeError: 'No se puede eliminar: puede tener citas registradas.'
    }).subscribe(ok => {
      if (!ok) return;
      this.listaPacientes.update(lista => lista.filter(x => x !== item));
      this.aviso('Paciente eliminado');
    });
  }

  edad(fecha: string): number | null {
    if (!fecha) return null;
    const [y, m, d] = fecha.split('-').map(Number);
    const hoy = new Date();
    let edad = hoy.getFullYear() - y;
    if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) edad--;
    return edad;
  }

  private aviso(msg: string, error = false) {
    this.snack.open(msg, 'OK', { duration: 3000, panelClass: error ? 'snack-error' : 'snack-ok' });
  }
}
