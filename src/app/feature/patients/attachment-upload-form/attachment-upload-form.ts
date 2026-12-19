import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { CreateAttachmentDto, XRAY_CATEGORY } from '../../../core/models/attachment.model';
import { fieldErrorMessage, fieldInputClass, isFieldInvalid } from '../../../shared/utils/form-validation.util';
import { applyServerError } from '../../../shared/utils/server-errors.util';

export interface AttachmentUploadPayload {
  file: File;
  dto: CreateAttachmentDto;
}

const STUDY_TYPES: { value: string; label: string }[] = [
  { value: 'periapical', label: 'Periapical' },
  { value: 'panoramica', label: 'Panorámica' },
  { value: 'bitewing', label: 'Bitewing' },
  { value: 'cbct', label: 'CBCT' },
  { value: 'otra', label: 'Otra' },
];

// Alta de radiografía: archivo + metadata opcional. Sin campo de nota (el
// backend no lo tiene — se omite, no se inventa).
@Component({
  selector: 'app-attachment-upload-form',
  imports: [ReactiveFormsModule],
  templateUrl: './attachment-upload-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttachmentUploadForm {
  private fb = inject(FormBuilder);

  submitted = output<AttachmentUploadPayload>();
  cancelled = output<void>();

  readonly studyTypes = STUDY_TYPES;
  readonly inputClass = fieldInputClass;
  readonly isInvalid = isFieldInvalid;
  readonly errorMessage = fieldErrorMessage;

  file = signal<File | null>(null);
  fileError = signal<string | null>(null);

  form = this.fb.group({
    study_type: [''],
    tooth_fdi: [''],
    taken_at: [''],
  });

  onFileSelected(input: HTMLInputElement): void {
    this.fileError.set(null);
    this.file.set(input.files?.[0] ?? null);
  }

  applyServerError(err: unknown): boolean {
    return applyServerError(this.form, err);
  }

  submit(): void {
    const file = this.file();
    if (!file) {
      this.fileError.set('Elige un archivo.');
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    this.submitted.emit({
      file,
      dto: {
        category: XRAY_CATEGORY,
        tooth_fdi: raw.tooth_fdi ? Number(raw.tooth_fdi) : null,
        study_type: raw.study_type || null,
        taken_at: raw.taken_at || null,
      },
    });
  }
}
