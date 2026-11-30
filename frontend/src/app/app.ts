import { Component } from '@angular/core';
import { httpResource } from '@angular/common/http';

interface Status {
  message: string;
}

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly status = httpResource<Status>(() => '/api/status');
}
