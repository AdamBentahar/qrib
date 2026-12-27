import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { caseInterceptor } from './case-interceptor';

describe('caseInterceptor', () => {
  it('sends snake_case and receives camelCase, at any depth', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([caseInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    let received: unknown;

    TestBed.inject(HttpClient)
      .post('/questions', { question: { placeName: 'Agdal' } })
      .subscribe((body) => (received = body));
    const exchange = TestBed.inject(HttpTestingController).expectOne('/questions');
    exchange.flush({ questions: [{ distance_m: 350, place_name: null }] });

    expect(exchange.request.body).toEqual({ question: { place_name: 'Agdal' } });
    expect(received).toEqual({ questions: [{ distanceM: 350, placeName: null }] });
  });
});
