import DataTable from './admin/DataTable';
import React from 'react';
import { Link } from 'react-router-dom';

const CertificatesList = ({ certificates }) => {
  if (!certificates || certificates.length === 0) {
    return (
      <div className="card shadow-sm">
        <div className="card-body text-center py-5">
          <div className="text-muted">
            <i className="bi bi-file-earmark-text" style={{ fontSize: '2rem' }}></i>
            <p className="mt-3">No certificates earned yet</p>
            <p className="small">Complete courses to earn certificates!</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card shadow-sm">
      <div className="card-header bg-light">
        <h5 className="mb-0">Your Certificates</h5>
      </div>
      <div className="card-body">
        <DataTable data={certificates} label="certificates" columns={[
          { key: 'courseTitle', label: 'Course' },
          { key: 'issueDate', label: 'Issued', render: certificate => new Date(certificate.issueDate).toLocaleDateString() },
          { key: 'uniqueCode', label: 'Certificate ID' },
          { key: 'actions', label: 'Actions', render: certificate => <div className="d-flex gap-2"><Link className="btn btn-sm btn-outline-primary" to={`/certificate/${certificate.courseId}`}>View</Link><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => navigator.clipboard.writeText(`${window.location.origin}/verify-certificate/${certificate.uniqueCode}`)}>Copy link</button></div> },
        ]}/>
      </div>
    </div>
  );
};

export default CertificatesList;
