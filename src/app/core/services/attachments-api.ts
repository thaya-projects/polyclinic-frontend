import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Attachment, AttachmentSignedUrl, AttachmentsQuery, CreateAttachmentDto } from '../models/attachment.model';
import { PagedResult } from '../models/paged-result.model';

// Capa HTTP pura — sin estado. AttachmentsService la consume. Primer
// multipart/form-data del proyecto: FormData en vez de un *Dto JSON — el
// browser pone el Content-Type con boundary solo, no hay que setearlo
// (el authInterceptor solo agrega el header Authorization, no toca Content-Type).
@Injectable({ providedIn: 'root' })
export class AttachmentsApi {
  private http = inject(HttpClient);
  private base = (patientId: string) => `${environment.apiUrl}/tenants/patients/${patientId}/attachments`;

  // GET /tenants/patients/:patientId/attachments?category=&page=&limit=
  getAll(patientId: string, query: AttachmentsQuery): Observable<PagedResult<Attachment>> {
    let params = new HttpParams().set('page', query.page).set('limit', query.limit);
    if (query.category) params = params.set('category', query.category);
    return this.http.get<PagedResult<Attachment>>(this.base(patientId), { params });
  }

  // POST /tenants/patients/:patientId/attachments — multipart (archivo + metadata).
  upload(patientId: string, file: File, dto: CreateAttachmentDto): Observable<Attachment> {
    const form = new FormData();
    form.set('file', file);
    form.set('category', dto.category);
    if (dto.encounter_id) form.set('encounter_id', dto.encounter_id);
    if (dto.tooth_fdi != null) form.set('tooth_fdi', String(dto.tooth_fdi));
    if (dto.study_type) form.set('study_type', dto.study_type);
    if (dto.taken_at) form.set('taken_at', dto.taken_at);
    return this.http.post<Attachment>(this.base(patientId), form);
  }

  // GET /tenants/attachments/:id/url — URL firmada, sin header de auth.
  getSignedUrl(id: string): Observable<AttachmentSignedUrl> {
    return this.http.get<AttachmentSignedUrl>(`${environment.apiUrl}/tenants/attachments/${id}/url`);
  }

  // DELETE /tenants/attachments/:id — baja lógica.
  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/tenants/attachments/${id}`);
  }
}
