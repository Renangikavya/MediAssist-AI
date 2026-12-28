import api from './api';

export async function fetchDepartments() {
  const { data } = await api.get('/catalog/departments');
  return data.departments;
}

export async function fetchDoctors(departmentId) {
  const { data } = await api.get('/catalog/doctors', {
    params: departmentId ? { departmentId } : undefined,
  });
  return data.doctors;
}
