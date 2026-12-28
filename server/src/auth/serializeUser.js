function dateOnly(value) {
  return value?.toISOString().slice(0, 10) ?? null;
}

export function serializeUser(user) {
  const result = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role.toLowerCase(),
    profilePhotoUrl: user.profilePhotoKey ? `/api/files/profile-photos/${encodeURIComponent(user.id)}` : null,
  };

  if (user.patient) {
    Object.assign(result, {
      patientId: user.patient.patientNumber,
      dob: dateOnly(user.patient.dateOfBirth),
      gender: user.patient.gender,
      phone: user.patient.phone,
      address: user.patient.address,
      emergencyContact: user.patient.emergencyContact,
      status: user.patient.status.toLowerCase(),
    });
  }

  if (user.doctor) {
    Object.assign(result, {
      doctorId: user.doctor.id,
      departmentId: user.doctor.departmentId,
      department: user.doctor.department?.name,
      specialization: user.doctor.specialization,
      experience: user.doctor.experience,
      education: user.doctor.education,
      about: user.doctor.about,
      avatar: user.doctor.avatar,
      status: user.doctor.status.toLowerCase(),
    });
  }

  return result;
}