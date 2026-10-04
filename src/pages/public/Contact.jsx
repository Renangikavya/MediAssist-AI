import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';

export default function Contact() {
  const { showToast } = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    showToast('Thank you — our care team will respond shortly (demo).', 'success');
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
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Message</label>
              <textarea className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" rows={4} required />
            </div>
            <Button type="submit">Submit</Button>
          </form>
        </Card>
        <div className="space-y-4 text-slate-600">
          <p><strong>Emergency:</strong> 108 (demo line)</p>
          <p><strong>Appointments:</strong> 1800-123-4567</p>
          <p><strong>Email:</strong> care@mediassist.ai</p>
          <p><strong>Address:</strong> MediAssist Health Campus, Hyderabad, India</p>
        </div>
      </div>
    </div>
  );
}
