<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Invitation for a new staff member (Step 7 §11.10): a link to set their own
 * password, valid for 3 days. Nobody else ever sees or chooses the password.
 */
class StaffInvitation extends Notification
{
    use Queueable;

    public function __construct(
        private readonly string $token,
        private readonly string $roleLabel,
        private readonly ?string $invitedBy,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $url = rtrim((string) config('app.frontend_url'), '/').'/reset-password?'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->getEmailForPasswordReset(),
            'invite' => 1,
        ]);

        return (new MailMessage)
            ->subject('You have been invited to the Jayma Motors admin panel')
            ->greeting('Hello '.$notifiable->name.',')
            ->line($this->invitedBy
                ? $this->invitedBy.' has given you a '.$this->roleLabel.' account on the Jayma Motors admin panel.'
                : 'You have been given a '.$this->roleLabel.' account on the Jayma Motors admin panel.')
            ->line('Click the button below to set your password. The link works for 3 days.')
            ->action('Set my password', $url)
            ->line('After that, log in at '.rtrim((string) config('app.frontend_url'), '/').'/admin/login with this email address.')
            ->line('If you were not expecting this, you can ignore this email.');
    }
}
