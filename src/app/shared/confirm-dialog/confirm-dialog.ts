import { Component, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

export interface ConfirmData {
  titulo: string;
  mensaje: string;
  /** Datos que se muestran en el modal para revisar antes de confirmar */
  detalle?: { etiqueta: string; valor: string }[];
  textoConfirmar?: string;
  icono?: string;
  /** 'peligro' pinta el modal en rojo (para eliminar) */
  tipo?: 'normal' | 'peligro';
  /** La petición al backend. El modal la ejecuta y muestra "cargando" mientras responde. */
  accion: () => Observable<unknown>;
  mensajeError?: string;
}

/**
 * Abre el modal y devuelve un Observable que emite true si la acción se completó
 * o false/undefined si el usuario canceló.
 */
export function abrirConfirmacion(dialog: MatDialog, data: ConfirmData): Observable<boolean | undefined> {
  return dialog
    .open(ConfirmDialog, { data, width: '440px', autoFocus: 'dialog' })
    .afterClosed();
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.css'
})
export class ConfirmDialog {
  data = inject<ConfirmData>(MAT_DIALOG_DATA);
  private ref = inject(MatDialogRef<ConfirmDialog, boolean>);

  procesando = signal(false);
  error = signal('');

  confirmar() {
    this.procesando.set(true);
    this.error.set('');
    // Mientras se guarda/elimina no se puede cerrar el modal
    this.ref.disableClose = true;

    this.data.accion().subscribe({
      next: () => this.ref.close(true),
      error: () => {
        this.procesando.set(false);
        this.ref.disableClose = false;
        this.error.set(this.data.mensajeError ?? 'Ocurrió un error, intenta de nuevo.');
      }
    });
  }
}
