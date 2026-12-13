/** Shown on the Media page until the Cloudinary environment variables are set. */
export function MediaSetupNotice() {
  return (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <h2 className="admin-panel-title">Connect Cloudinary</h2>
      </div>
      <div className="admin-note-body">
        <p>Images and PDFs are stored in Cloudinary. Until it is connected, uploads are switched off and everything else keeps working.</p>
        <ol>
          <li>Create a free account at cloudinary.com.</li>
          <li>
            In the Cloudinary dashboard open the API keys page and copy the <strong>API environment variable</strong>. It looks like{" "}
            <code className="admin-code">cloudinary://123456789:abcdef@your-cloud-name</code>.
          </li>
          <li>
            Add it as <code className="admin-code">CLOUDINARY_URL</code> in <code className="admin-code">.env.local</code> and in Vercel (Project, Settings,
            Environment Variables), then redeploy. You can also set the three values separately:{" "}
            <code className="admin-code">CLOUDINARY_CLOUD_NAME</code>, <code className="admin-code">CLOUDINARY_API_KEY</code>,{" "}
            <code className="admin-code">CLOUDINARY_API_SECRET</code>.
          </li>
          <li>
            For PDFs on a free Cloudinary plan: Settings, Security, tick <strong>Allow delivery of PDF and ZIP files</strong>. Otherwise PDF links will not
            open.
          </li>
        </ol>
        <p className="admin-muted">The API secret is only ever used on the server. It is never sent to a browser.</p>
      </div>
    </div>
  );
}
