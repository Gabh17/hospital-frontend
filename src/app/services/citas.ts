
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class CitaService {
  url = 'http://localhost:8080/api/citas';

  constructor(private http: HttpClient) {}

  obtenerTodas() {
    return this.http.get<any>(this.url);
  }

  guardar(cita: any) {
    return this.http.post(this.url, cita);
  }

  eliminar(id: number) {
    return this.http.delete(this.url + '/' + id);
  }

}
