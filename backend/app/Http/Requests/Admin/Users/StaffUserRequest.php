<?php

namespace App\Http\Requests\Admin\Users;

use App\Enums\Role;
use App\Models\User;
use App\Services\Support\PhoneNumber;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * POST /admin/users (invite) and PATCH /admin/users/{user} (Step 7 §11.10).
 * Email is set once at invitation (it is the login); name, phone and role can change.
 */
class StaffUserRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $tidy = [];
        if (is_string($this->input('name'))) {
            $tidy['name'] = trim($this->input('name'));
        }
        if (is_string($this->input('email'))) {
            $tidy['email'] = Str::lower(trim($this->input('email')));
        }
        if ($this->has('phone')) {
            $phone = $this->input('phone');
            $phone = is_string($phone) ? trim($phone) : $phone;
            // Normalised so the unique check compares like with like; invalid input is kept for the error.
            $tidy['phone'] = $phone === '' || $phone === null ? null : (PhoneNumber::normalize($phone) ?? $phone);
        }
        $this->merge($tidy);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $creating = $this->isMethod('post');
        /** @var User|null $user */
        $user = $this->route('user');
        $sometimes = $creating ? 'required' : 'sometimes';

        return [
            'name' => [$sometimes, 'string', 'min:2', 'max:100'],
            'email' => $creating
                ? ['required', 'string', 'email', 'max:191', Rule::unique('users', 'email')]
                : ['prohibited'],
            'phone' => [
                'nullable',
                'string',
                function (string $attribute, mixed $value, \Closure $fail) {
                    if (! PhoneNumber::isValid($value)) {
                        $fail('Enter a valid Bangladeshi mobile number, e.g. 01711-949110.');
                    }
                },
                Rule::unique('users', 'phone')->ignore($user?->getKey()),
            ],
            'role' => [$sometimes, Rule::in(Role::staffRoles())],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'email.unique' => 'This email is already used by another account.',
            'email.prohibited' => 'The email is the login and cannot be changed here.',
            'phone.unique' => 'This phone number is already used by another account.',
            'role.in' => 'Choose Super Admin, Manager or Service Advisor.',
        ];
    }
}
