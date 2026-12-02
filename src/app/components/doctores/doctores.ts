import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { DoctorService } from '../../services/doctores';
import { idDe, listaDe } from '../../utils/hal';
import { abrirConfirmacion } from '../../shared/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-doctores',
  standalone: true,
  imports: [
    FormsModule, CommonModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatIconModule, MatTableModule, MatTooltipModule, MatProgressBarModule
  ],
  templateUrl: './doctores.html',
  styleUrl: './doctores.css'
})
export class DoctoresComponent implements OnInit {
  private snack = inject(MatSnackBar);
  private dialog = inject(MatDialog);

  listaDoctores = signal<any[]>([]);
  cargando = signal(false);
  columnas = ['nombre', 'especialidad', 'cedula', 'contacto', 'consultorio', 'acciones'];

  doctor: any = this.doctorVacio();

  constructor(private doctorService: DoctorService) {}

  ngOnInit() {
    this.cargarDatos();
  }

  doctorVacio() {
    return { nombre: '', apellido: '', especialidad: '', cedula_profesional: '', telefono: '', correo: '', consultorio: '' };
  }

  cargarDatos() {
    this.cargando.set(true);
    this.doctorService.obtenerTodos().subscribe({
      next: (res: any) => {
        this.listaDoctores.set(listaDe(res, 'doctores', 'doctors'));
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
    const d = this.doctor;
    abrirConfirmacion(this.dialog, {
      titulo: 'Guardar doctor',
      mensaje: 'Revisa que los datos sean correctos.',
      icono: 'person_add',
      textoConfirmar: 'Guardar',
      detalle: [
        { etiqueta: 'Nombre', valor: `${d.nombre} ${d.apellido}` },
        { etiqueta: 'Especialidad', valor: d.especialidad },
        { etiqueta: 'Cédula', valor: d.cedula_profesional },
        { etiqueta: 'Consultorio', valor: d.consultorio }
      ],
      accion: () => this.doctorService.guardar(d),
      mensajeError: 'No se pudo guardar. ¿La cédula o el correo ya existen?'
    }).subscribe(ok => {
      if (!ok) return;
      this.aviso('Doctor guardado');
      this.cargarDatos();
      this.doctor = this.doctorVacio();
      form.resetForm(this.doctor);
    });
  }

  borrar(item: any) {
    abrirConfirmacion(this.dialog, {
      titulo: 'Eliminar doctor',
      mensaje: `¿Seguro que quieres eliminar al Dr(a). ${item.nombre} ${item.apellido}? Esta acción no se puede deshacer.`,
      tipo: 'peligro',
      textoConfirmar: 'Eliminar',
      accion: () => this.doctorService.eliminar(idDe(item)),
      mensajeError: 'No se puede eliminar: puede tener citas asignadas.'
    }).subscribe(ok => {
      if (!ok) return;
      // Se quita de la tabla al instante, sin volver a pedir toda la lista
      this.listaDoctores.update(lista => lista.filter(x => x !== item));
      this.aviso('Doctor eliminado');
    });
  }

  private aviso(msg: string, error = false) {
    this.snack.open(msg, 'OK', { duration: 3000, panelClass: error ? 'snack-error' : 'snack-ok' });
  }
}
