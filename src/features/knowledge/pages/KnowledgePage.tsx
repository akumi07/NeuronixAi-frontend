import { Page } from '../../../components/Page'
import { DocumentList } from '../components/DocumentList'
import { UploadPanel } from '../components/UploadPanel'
import { useKnowledge } from '../hooks/useKnowledge'

export default function KnowledgePage() {
  const k = useKnowledge()
  return (
    <Page title="Knowledge" description="Upload PDFs, then attach them to a chat.">
      <div className="space-y-6">
        <UploadPanel uploading={k.uploading} progress={k.progress} invalid={k.invalid} failure={k.uploadFailure} note={k.uploadNote} onChoose={k.choose} />
        <DocumentList k={k} />
      </div>
    </Page>
  )
}
