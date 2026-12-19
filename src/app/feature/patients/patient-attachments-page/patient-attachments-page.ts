import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PatientFichaTabs } from '../patient-ficha-tabs/patient-ficha-tabs';
import { Pagination } from '../../../shared/components/pagination/pagination';
import { Modal } from '../../../shared/components/modal/modal';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { AttachmentUploadForm, AttachmentUploadPayload } from '../attachment-upload-form/attachment-upload-form';
import { AttachmentsService } from '../../../core/services/attachments.service';
import { Attachment, AttachmentsQuery, XRAY_CATEGORY } from '../../../core/models/attachment.model';
import { PageTitleService } from '../../../core/services/page-title.service';
import { attachmentRemoveErrorMessage, attachmentUploadErrorMessage } from '../../../shared/utils/attachments-error.util';

const PAGE_SIZE = 12;

// Radiografías del paciente (/patients/:patientId/attachments) — primer
// feature de subida de archivos del proyecto. Sin feature flag: el módulo
// de adjuntos del backend no está gateado (confirmado contra FeatureModules).
@Component({
  selector: 'app-patient-attachments-page',
  imports: [PatientFichaTabs, Pagination, Modal, ConfirmDialog, AttachmentUploadForm],
  templateUrl: './patient-attachments-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientAttachmentsPage {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private attachmentsSvc = inject(AttachmentsService);
  private readonly uploadForm = viewChild(AttachmentUploadForm);

  readonly pageSize = PAGE_SIZE;

  readonly patientId = signal('');
  readonly showAll = signal(false);
  readonly page = signal(1);

  readonly items = this.attachmentsSvc.getAll();
  readonly loading = this.attachmentsSvc.loading;
  readonly loadError = this.attachmentsSvc.error;
  readonly total = this.attachmentsSvc.total;

  // URL firmada por adjunto — no hay binario en la metadata, esta URL es lo
  // único que sirve para ver/descargar (y para la miniatura, si es imagen).
  readonly signedUrls = signal<Record<string, string | undefined>>({});

  uploading = signal(false);
  uploadError = signal<string | null>(null);

  toRemove = signal<Attachment | null>(null);
  removeError = signal<string | null>(null);
  readonly removeMessage = computed(() => {
    const err = this.removeError();
    if (err) return err;
    return this.toRemove() ? '¿Seguro que quieres eliminar este adjunto? No se va a poder deshacer.' : '';
  });

  constructor() {
    inject(PageTitleService).set('Radiografías');

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
      this.patientId.set(params.get('patientId') ?? '');
      this.page.set(1);
    });

    effect(() => {
      const id = this.patientId();
      const query = this.currentQuery();
      if (!id) return;
      untracked(() => this.attachmentsSvc.load(id, query));
    });

    effect(() => {
      const list = this.items();
      untracked(() => this.loadSignedUrls(list));
    });
  }

  private currentQuery(): AttachmentsQuery {
    return { category: this.showAll() ? undefined : XRAY_CATEGORY, page: this.page(), limit: PAGE_SIZE };
  }

  private reload(): void {
    this.attachmentsSvc.load(this.patientId(), this.currentQuery());
  }

  private loadSignedUrls(list: readonly Attachment[]): void {
    const pending = list.filter(a => !(a.id in this.signedUrls()));
    if (pending.length === 0) return;
    forkJoin(pending.map(a => this.attachmentsSvc.getSignedUrl(a.id))).subscribe(results => {
      const next = { ...this.signedUrls() };
      results.forEach((r, i) => (next[pending[i].id] = r.url));
      this.signedUrls.set(next);
    });
  }

  isImage(a: Attachment): boolean {
    return a.content_type.startsWith('image/');
  }

  toggleShowAll(value: boolean): void {
    this.showAll.set(value);
    this.page.set(1);
  }

  setPage(page: number): void {
    this.page.set(page);
  }

  goToFicha(): void {
    this.router.navigate(['/patients', this.patientId()]);
  }

  openUpload(): void {
    this.uploadError.set(null);
    this.uploading.set(true);
  }

  closeUpload(): void {
    this.uploading.set(false);
  }

  submitUpload(): void {
    this.uploadForm()?.submit();
  }

  onUpload(payload: AttachmentUploadPayload): void {
    this.uploadError.set(null);
    this.attachmentsSvc.upload(this.patientId(), payload.file, payload.dto).subscribe({
      next: () => {
        this.uploading.set(false);
        this.reload();
      },
      error: err =>
        this.uploadError.set(this.uploadForm()?.applyServerError(err) ? null : attachmentUploadErrorMessage(err)),
    });
  }

  requestRemove(a: Attachment): void {
    this.toRemove.set(a);
    this.removeError.set(null);
  }

  cancelRemove(): void {
    this.toRemove.set(null);
  }

  confirmRemove(): void {
    const a = this.toRemove();
    if (!a) return;
    this.attachmentsSvc.remove(a.id).subscribe({
      next: () => {
        this.toRemove.set(null);
        this.reload();
      },
      error: err => this.removeError.set(attachmentRemoveErrorMessage(err)),
    });
  }

  formatDate(iso: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
  }
}
