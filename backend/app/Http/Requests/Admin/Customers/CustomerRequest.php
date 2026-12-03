<?php

namespace App\Http\Requests\Admin\Customers;

use App\Services\Support\PhoneNumber;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

/**
 * POST /admin/customers (walk-in) and PATCH /admin/customers/{customer}
 * (Step 7 §11.4). On PATCH only the fields sent are checked.
 */
class CustomerRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $tidy = [];
        foreach (['name', 'address', 'notes'] as $key) {
            if (is_string($this->input($key))) {
                $tidy[$key] = trim($this->input($key)) === '' && $key !== 'name' ? null : trim($this->input($key));
            }
        }
        if (is_string($this->input('email'))) {
            $email = Str::lower(trim($this->input('email')));
            $tidy['email'] = $email === '' ? null : $email;
        }
        if (is_string($this->input('phone'))) {
            $tidy['phone'] = PhoneNumber::normalize($this->input('phone')) ?? trim($this->input('phone'));
        }
        $this->merge($tidy);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $required = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$required, 'string', 'min:2', 'max:100'],
            'phone' => [
                $required,
                'string',
                function (string $attribute, mixed $value, \Closure $fail) {
                    if (! PhoneNumber::isValid($value)) {
                        $fail('Enter a valid Bangladeshi mobile number, e.g. 01711-949110.');
                    }
                },
            ],
            'email' => ['nullable', 'string', 'email', 'max:191'],
            'address' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
