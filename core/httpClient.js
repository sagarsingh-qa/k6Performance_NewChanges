import http from 'k6/http';
import { check } from 'k6';

export function post(url, payload, headers) {
    const response = http.post(url, payload, headers);

    check(response, {
        'status is 200': (r) => r.status === 200
    });

    return response;
}