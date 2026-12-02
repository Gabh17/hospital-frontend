

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class PacienteService {
url = 'http://localhost:8080/api/pacientes';

constructor(private http: HttpClient) {}

obtenerTodos() {
    return this.http.get<any>(this.url);
}

guardar(paciente: any) {
    return this.http.post(this.url, paciente);
}

eliminar(id: number) {
    return this.http.delete(this.url + '/' + id);
}
}

