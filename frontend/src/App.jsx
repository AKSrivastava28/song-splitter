import React, { useState } from 'react';
import './App.css';
import Upload from './pages/Upload';
import Processing from './pages/Processing';
import Mixer from './pages/Mixer';

function App() {
  const [currentPage, setCurrentPage] = useState('upload'); // 'upload', 'processing', 'mixer'
  const [fileId, setFileId] = useState(null);
  const [fileName, setFileName] = useState(null);

  const handleUploadSuccess = (uploadedFileId, uploadedFileName) => {
    setFileId(uploadedFileId);
    setFileName(uploadedFileName);
    setCurrentPage('processing');
  };

  const handleProcessingComplete = () => {
    setCurrentPage('mixer');
  };

  const handleUploadNew = () => {
    setFileId(null);
    setFileName(null);
    setCurrentPage('upload');
  };

  return (
    <div className="App">
      {currentPage === 'upload' && (
        <Upload onUploadSuccess={handleUploadSuccess} />
      )}

      {currentPage === 'processing' && fileId && (
        <Processing
          fileId={fileId}
          fileName={fileName}
          onComplete={handleProcessingComplete}
        />
      )}

      {currentPage === 'mixer' && fileId && (
        <Mixer
          fileId={fileId}
          fileName={fileName}
          onUploadNew={handleUploadNew}
        />
      )}
    </div>
  );
}

export default App;
