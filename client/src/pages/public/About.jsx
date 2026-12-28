import Card from '../../components/ui/Card';

export default function About() {
  return (
    <div className="page-container py-12">
      <h1 className="text-3xl font-bold text-slate-900">About MediAssist AI</h1>
      <p className="mt-4 max-w-3xl text-lg text-slate-600">
        MediAssist AI is a modern hospital and patient-care platform designed to connect patients, doctors, and hospital administration through one secure digital experience.
      </p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="font-semibold text-primary-800">Our mission</h2>
          <p className="mt-2 text-sm text-slate-600">
            Make quality healthcare accessible with clear online tools — especially for patients who need simple, trustworthy interfaces.
          </p>
        </Card>
        <Card>
          <h2 className="font-semibold text-primary-800">Privacy & data use</h2>
          <p className="mt-2 text-sm text-slate-600">
            Patient and care records are stored by the configured MediAssist server. The AI assistant sends your message, recent chat history, and topic-matched record details to the configured AI provider. Review your organization’s privacy notice before using a production deployment.
          </p>
        </Card>
      </div>
    </div>
  );
}
