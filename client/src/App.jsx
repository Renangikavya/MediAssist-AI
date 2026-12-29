import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import PatientLayout from './layouts/PatientLayout';
import DoctorLayout from './layouts/DoctorLayout';
import AdminLayout from './layouts/AdminLayout';

import Home from './pages/public/Home';
import About from './pages/public/About';
import Doctors from './pages/public/Doctors';
import Departments from './pages/public/Departments';
import Services from './pages/public/Services';
import Contact from './pages/public/Contact';
import Login from './pages/public/Login';
import Register from './pages/public/Register';
import ForgotPassword from './pages/public/ForgotPassword';

import PatientDashboard from './pages/patient/Dashboard';
import PatientAppointments from './pages/patient/Appointments';
import PatientDoctors from './pages/patient/PatientDoctors';
import Records from './pages/patient/Records';
import Prescriptions from './pages/patient/Prescriptions';
import PatientReports from './pages/patient/Reports';
import Medicines from './pages/patient/Medicines';
import Deliveries from './pages/patient/Deliveries';
import AIAssistant from './pages/patient/AIAssistant';
import Notifications from './pages/patient/Notifications';
import Profile from './pages/patient/Profile';

import DoctorDashboard from './pages/doctor/Dashboard';
import DoctorAppointments from './pages/doctor/Appointments';
import DoctorPatients from './pages/doctor/Patients';
import PatientDetail from './pages/doctor/PatientDetail';
import DoctorPrescriptions from './pages/doctor/Prescriptions';
import DoctorReports from './pages/doctor/Reports';
import DoctorProfile from './pages/doctor/Profile';

import AdminDashboard from './pages/admin/Dashboard';
import AdminPatients from './pages/admin/Patients';
import AdminDoctors from './pages/admin/Doctors';
import AdminDepartments from './pages/admin/Departments';
import AdminAppointments from './pages/admin/Appointments';
import AdminReports from './pages/admin/Reports';
import AdminMedicines from './pages/admin/Medicines';
import AdminDeliveries from './pages/admin/Deliveries';
import AdminNotifications from './pages/admin/Notifications';
import AuditLogs from './pages/admin/AuditLogs';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="doctors" element={<Doctors />} />
        <Route path="departments" element={<Departments />} />
        <Route path="services" element={<Services />} />
        <Route path="contact" element={<Contact />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
      </Route>

      <Route path="/patient" element={<PatientLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<PatientDashboard />} />
        <Route path="appointments" element={<PatientAppointments />} />
        <Route path="doctors" element={<PatientDoctors />} />
        <Route path="records" element={<Records />} />
        <Route path="prescriptions" element={<Prescriptions />} />
        <Route path="reports" element={<PatientReports />} />
        <Route path="medicines" element={<Medicines />} />
        <Route path="deliveries" element={<Deliveries />} />
        <Route path="ai-assistant" element={<AIAssistant />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="/doctor" element={<DoctorLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DoctorDashboard />} />
        <Route path="appointments" element={<DoctorAppointments />} />
        <Route path="patients" element={<DoctorPatients />} />
        <Route path="patients/:patientId" element={<PatientDetail />} />
        <Route path="prescriptions" element={<DoctorPrescriptions />} />
        <Route path="reports" element={<DoctorReports />} />
        <Route path="profile" element={<DoctorProfile />} />
      </Route>

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="patients" element={<AdminPatients />} />
        <Route path="doctors" element={<AdminDoctors />} />
        <Route path="departments" element={<AdminDepartments />} />
        <Route path="appointments" element={<AdminAppointments />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="medicines" element={<AdminMedicines />} />
        <Route path="deliveries" element={<AdminDeliveries />} />
        <Route path="notifications" element={<AdminNotifications />} />
        <Route path="audit-logs" element={<AuditLogs />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
