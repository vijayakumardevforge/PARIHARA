import React, { useEffect, useState } from 'react';
import { X, Download, Shield } from 'lucide-react';
import { fetchDocumentBlobUrl, getApiError } from '../api/client';

export function Modal({ title, onClose, wide = false, children }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal-box ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function PrivateDocViewerModal({ doc, onClose }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [contentType, setContentType] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let activeUrl = null;
    let mounted = true;
    fetchDocumentBlobUrl(doc.id)
      .then(({ url, contentType: ct }) => {
        if (!mounted) {
          URL.revokeObjectURL(url);
          return;
        }
        activeUrl = url;
        setBlobUrl(url);
        setContentType(ct || doc.contentType);
      })
      .catch((err) => {
        if (mounted) setError(getApiError(err, 'Unable to load this restricted document.'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [doc]);

  return (
    <Modal title={`${doc.docType} — ${doc.fileName}`} onClose={onClose} wide>
      <div className="notice-info" style={{ marginBottom: 14 }}>
        <Shield size={16} style={{ flexShrink: 0, marginTop: 2 }} />
        <span>Restricted document fetched securely with your authorization token. Accessible only to the campaign owner and Admin.</span>
      </div>

      {loading && <div className="spinner" style={{ margin: '40px auto' }} />}
      {error && <div className="notice-error">{error}</div>}
      {!loading && !error && blobUrl && (
        <div>
          {contentType.includes('pdf') ? (
            <iframe
              src={blobUrl}
              title={doc.fileName}
              style={{ width: '100%', height: 500, border: '1px solid var(--border)', borderRadius: 12 }}
            />
          ) : (
            <img
              src={blobUrl}
              alt={doc.fileName}
              style={{ maxHeight: 520, margin: '0 auto', borderRadius: 12, border: '1px solid var(--border)' }}
            />
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
            <a href={blobUrl} download={doc.fileName} className="btn btn-navy btn-sm">
              <Download size={14} /> Download File
            </a>
          </div>
        </div>
      )}
    </Modal>
  );
}
