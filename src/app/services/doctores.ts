
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class DoctorService {
  url = 'http://localhost:8080/api/doctores';

  constructor(private http: HttpClient) {}

  obtenerTodos() {
    return this.http.get<any>(this.url);
  }

  guardar(doctor: any) {
    return this.http.post(this.url, doctor);
  }

  eliminar(id: number) {
    return this.http.delete(this.url + '/' + id);
  }
}

