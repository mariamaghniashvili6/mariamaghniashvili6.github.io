import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';


export interface SignupPayload {
  firstName: string;
  lastName: string;
  age: number;
  gender: 'MALE' | 'FEMALE';
  email: string;
  password: string;
  phone: string;
  zipcode: string;
  address: string;
  avatar: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly base = 'https://api.everrest.educata.dev/auth';

  constructor(private http: HttpClient) {}

  signup(formData: SignupPayload): Observable<unknown> {
    return this.http.post(`${this.base}/sign_up`, formData);
  }

  signin(formData: Pick<SignupPayload, 'email' | 'password'>): Observable<any> {
    return this.http.post(`${this.base}/sign_in`, formData);
  }

  signout(formData: unknown): Observable<unknown> {
    return this.http.post(`${this.base}/sign_out`, formData);
  }

delete(token: string): Observable<unknown> {
  return this.http.delete(`${this.base}/delete`, {
    headers: { Authorization: `Bearer ${token}` }
  });
}

  verifyEmail(email: string): Observable<unknown> {
    return this.http.post(`${this.base}/verify_email`, { email });
  }
  
  getCurrentUser(token: string): Observable<unknown> {
    return this.http.get(`${this.base}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }

}