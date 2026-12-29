import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import { useState } from 'react';

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="page-container py-12">
      <h1 className="text-3xl font-bold text-slate-900">Contact us</h1>
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold text-slate-900">Send a message</h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <Input label="Full name" name="name" required />
            <Input label="Email" type="email" name="email" required />
            <Input label="Phone" name="phone" />
            <div>
              <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium text-slate-700">Message</label>
              <textarea id="contact-message" name="message" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" rows={4} required />
            </div>
            <Button type="submit">Submit</Button>
            {submitted && <p role="status" className="text-sm text-amber-800">Online submissions are not enabled for this deployment. Please contact the hospital directly.</p>}
          </form>
        </Card>
        <div className="space-y-4 text-slate-600">
          <p><strong>Emergency:</strong> Call your local emergency number or go to the nearest emergency department.</p>
          <p><strong>Appointments:</strong> Sign in to book and manage appointments.</p>
          <p><strong>Contact details:</strong> Use the hospital’s verified contact channels for this deployment.</p>
        </div>
      </div>
    </div>
  );
}
