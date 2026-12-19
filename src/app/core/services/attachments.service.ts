import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, tap } from 'rxjs';
import { AttachmentsApi } from './attachments-api';
import { Attachment, AttachmentSignedUrl, AttachmentsQuery, CreateAttachmentDto } from '../models/attachment.model';
import { attachmentsListErrorMessage } from '../../shared/utils/attachments-error.util';

@Injectable({ providedIn: 'root' })
export class AttachmentsService {
  private api = inject(AttachmentsApi);
  private platformId = inject(PLATFORM_ID);

  private readonly records = signal<Attachment[]>([]);
  private readonly totalSignal = signal(0);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly total = this.totalSignal.asReadonly();

  getAll() {
    return this.records.asReadonly();
  }

  // GET /tenants/patients/:patientId/attachments?category=&page=&limit=
  load(patientId: string, query: AttachmentsQuery): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    this.api.getAll(patientId, query).subscribe({
      next: res => {
        this.records.set(res.items);
        this.totalSignal.set(res.total_count);
        this.loadingSignal.set(false);
      },
      error: err => {
        this.loadingSignal.set(false);
        this.errorSignal.set(attachmentsListErrorMessage(err));
      },
    });
  }

  // POST /tenants/patients/:patientId/attachments — quien llama decide si
  // conviene recargar la página actual (mismo criterio que PatientsService).
  upload(patientId: string, file: File, dto: CreateAttachmentDto): Observable<Attachment> {
    return this.api.upload(patientId, file, dto);
  }

  getSignedUrl(id: string): Observable<AttachmentSignedUrl> {
    return this.api.getSignedUrl(id);
  }

  // DELETE /tenants/attachments/:id — baja lógica: saca el registro de la
  // lista en memoria sin recargar toda la página.
  remove(id: string): Observable<void> {
    return this.api.remove(id).pipe(tap(() => this.records.update(list => list.filter(a => a.id !== id))));
  }
}
