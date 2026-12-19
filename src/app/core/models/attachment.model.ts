// Tabla `attachment` — categoría libre (string, sin catálogo cerrado en el
// backend); "radiografia" es la única con reglas propias (tooth_fdi/
// study_type solo aplican ahí, content_type restringido a imagen/PDF/DICOM).
export const XRAY_CATEGORY = 'radiografia';

export interface Attachment {
  id: string;
  tenant_id: string;
  patient_id: string;
  encounter_id: string | null;
  category: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
  storage_bucket: string;
  uploaded_by: string;
  created_at: string;
  tooth_fdi: number | null;
  study_type: string | null;
  taken_at: string | null;
  is_active: boolean;
}

// Body del alta (multipart/form-data) — el archivo en sí viaja aparte, no
// acá (ver AttachmentsApi.upload).
export interface CreateAttachmentDto {
  category: string;
  encounter_id?: string | null;
  tooth_fdi?: number | null;
  study_type?: string | null;
  taken_at?: string | null;
}

export interface AttachmentsQuery {
  category?: string;
  page: number;
  limit: number;
}

export interface AttachmentSignedUrl {
  url: string;
  expires_at: string;
}
