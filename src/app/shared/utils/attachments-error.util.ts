import { HttpErrorResponse } from '@angular/common/http';
import { specificErrorMessage, validationErrorMessage } from './http-error.util';

function baseAttachmentsMessage(err: HttpErrorResponse): string | null {
  if (err.status === 401) return 'Tu sesión expiró. Inicia sesión de nuevo.';
  if (err.status === 403) return 'No tienes permisos para gestionar adjuntos de este paciente.';
  if (err.status === 404) return 'El paciente o el adjunto ya no existen.';
  if (err.status === 0) return 'No se pudo conectar con el servidor.';
  return null;
}

// GET /tenants/patients/:patientId/attachments
export function attachmentsListErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    return (
      baseAttachmentsMessage(err) ??
      (typeof err.error?.message === 'string' ? err.error.message : 'No se pudo cargar los adjuntos.')
    );
  }
  return 'No se pudo cargar los adjuntos.';
}

// POST /tenants/patients/:patientId/attachments — 400/422 es casi siempre
// un dato del form (category/content_type/tooth_fdi/tamaño).
export function attachmentUploadErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    const specific = specificErrorMessage(err);
    if (specific) return specific;
    if (err.status === 400 || err.status === 422) {
      return validationErrorMessage(err) ?? 'No se pudo subir el archivo: hay un dato inválido.';
    }
    return (
      baseAttachmentsMessage(err) ??
      (typeof err.error?.message === 'string' ? err.error.message : 'No se pudo subir el archivo.')
    );
  }
  return 'No se pudo subir el archivo.';
}

// DELETE /tenants/attachments/:id
export function attachmentRemoveErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    return (
      baseAttachmentsMessage(err) ??
      (typeof err.error?.message === 'string' ? err.error.message : 'No se pudo eliminar el adjunto.')
    );
  }
  return 'No se pudo eliminar el adjunto.';
}

// GET /tenants/attachments/:id/url
export function attachmentSignedUrlErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    return (
      baseAttachmentsMessage(err) ??
      (typeof err.error?.message === 'string' ? err.error.message : 'No se pudo abrir el archivo.')
    );
  }
  return 'No se pudo abrir el archivo.';
}
