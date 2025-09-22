export interface Booking {
  _id: string;
  doctor: { _id: string; name: string; email: string; role: 'doctor' };
  patient: { _id: string; name: string; email: string; role: 'patient' };
  startTime: string;
  endTime: string;
  reason?: string;
  status: 'scheduled' | 'cancelled' | 'completed';
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBookingRequest {
  doctorId: string;
  patientId: string;
  startTime: string; 
  endTime: string; 
  reason?: string;
}

export interface UpdateStatusRequest {
  status: 'scheduled' | 'cancelled' | 'completed';
}
