import { ticketAttachmentUpload } from '@/hooks/fileuploads';
import { compressImageFile } from '@/util';
import { Spinner } from '@radix-ui/themes';
import { ErrorCallout } from 'components/Callouts';
import { announce } from 'components/LiveAnnouncer';
import { useId, useState } from 'react';
import Dropzone from 'react-dropzone';
import { twMerge } from 'tailwind-merge';

export default function SupportAttachmentUpload({ fileUploadPath, ticketMutationUrl } : { fileUploadPath : string, ticketMutationUrl : string }) {
  const [ uploadError, setUploadError ] = useState<string | null>(null);
  const [ loading, setLoading ] = useState<boolean>(false);
  const hintId = useId();

  const onDrop = async (acceptedFiles: File[]) => {
    // Dropzone isn't disabled while uploading: that removes its tabIndex and drops keyboard focus to <body> (WCAG 2.4.3).
    if (loading) return;
    const file = acceptedFiles[0]; // Only accepting 1 file at a time

    let compressedFile;
    try {
      compressedFile = await compressImageFile(file);
    } catch (err) {
      if (err instanceof Error) {
        setUploadError(err.message);
      }
      return;
    }

    setUploadError(null);
    setLoading(true);
    // Progress and success were only visual; errors were already announced by the callout (WCAG 4.1.3).
    announce(`Uploading ${file.name}`);

    ticketAttachmentUpload(fileUploadPath, compressedFile, ticketMutationUrl)
      .then(() => announce(`${file.name} uploaded`))
      .catch((err) => setUploadError(err.message))
      .finally(() => setLoading(false));
  };

  return (
    <>
      {uploadError && <ErrorCallout announce>{uploadError}</ErrorCallout>}
      <Dropzone
        accept={{
          'image/png' : [ '.png' ],
          'image/jpeg' : [ '.jpeg' ],
          'image/webp' : [ '.webp' ],
          'image/gif' : [ '.gif' ],
          'image/bmp' : [ '.bmp' ],
          'image/heic' : [ '.heic' ],
          'image/tiff' : [ '.tiff' ],
          'image/svg+xml' : [ '.svg' ],
        }}
        multiple={false}
        onDrop={onDrop}
      >
        {({
          getRootProps, getInputProps, isFocused, isDragAccept, isDragReject,
        }) => (
          <section>
            {/* Outside the role="button" root so the input isn't a control nested in a control; the root opens it via a ref. */}
            <input {...getInputProps()} disabled={loading} />
            <div
              {...getRootProps({
                role : 'button',
                // Named by its visible text so voice-control users can say what they see (WCAG 2.5.3).
                'aria-labelledby' : hintId,
                'aria-disabled' : loading || undefined,
              })}
              className={twMerge(
                'flex flex-col items-center p-5 border border-dashed ',
                !isFocused && 'border-[var(--gray-7)] text-[var(--gray-11)] bg-[var(--gray-2)]',
                isFocused && 'border-[var(--gray-8)] text-[var(--gray-12)] bg-[var(--gray-3)]',
                isDragAccept && 'border-[var(--lime-7)] text-[var(--lime-11)]',
                isDragReject && 'border-[var(--red-7)] text-[var(--red-11)]',
              )}
            >
              <Spinner size="3" loading={loading}>
                <div id={hintId}>
                  <p>Drag and drop a file here, or click to select a file.</p>
                  <p>File will automatically upload.</p>
                </div>
              </Spinner>
            </div>
          </section>
        )}
      </Dropzone>
    </>
  );
}
