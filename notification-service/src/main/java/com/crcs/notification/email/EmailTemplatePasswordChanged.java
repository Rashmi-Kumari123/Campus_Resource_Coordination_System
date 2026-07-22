package com.crcs.notification.email;

import com.crcs.common.dto.notification.Notification;

import java.util.ArrayList;
import java.util.List;

public class EmailTemplatePasswordChanged implements EmailTemplateInterface {

    private String subject;
    private String textBody;
    private String htmlBody;
    private List<String> emailTo;
    private List<String> emailCc;
    private List<String> emailBcc;
    private String emailFrom;
    private List<String> attachments;
    private String customerName;

    @Override
    public void setNotification(Notification notification) {
        this.customerName = notification.getCommunicationParams().getContactName();
        if (this.customerName == null || this.customerName.isEmpty()) {
            this.customerName = "Valued User";
        }

        this.emailFrom = notification.getCommunicationParams().getFromEmail();
        if (this.emailFrom == null || this.emailFrom.isEmpty()) {
            this.emailFrom = DEFAULT_EMAIL_FROM;
        }

        this.emailTo = new ArrayList<>(notification.getCommunicationParams().getToEmailList());
        this.emailCc = notification.getCommunicationParams().getCcList() != null
                ? new ArrayList<>(notification.getCommunicationParams().getCcList())
                : new ArrayList<>();
        this.emailBcc = notification.getCommunicationParams().getBccList() != null
                ? new ArrayList<>(notification.getCommunicationParams().getBccList())
                : new ArrayList<>();
        this.attachments = notification.getData().getAttachmentUris() != null
                ? new ArrayList<>(notification.getData().getAttachmentUris())
                : new ArrayList<>();

        this.subject = "Your CampusRCS password was changed";
        this.textBody = buildTextBody();
        this.htmlBody = buildHtmlBody();
    }

    private String buildTextBody() {
        return String.format(
            "Hello %s,\n\n" +
            "This is a confirmation that the password for your Campus Resource Coordination System account was changed successfully.\n\n" +
            "If you made this change, no further action is needed.\n\n" +
            "If you did NOT change your password, please contact campus support immediately and secure your account.\n\n" +
            "Best regards,\n" +
            "The CampusRCS Team",
            customerName
        );
    }

    private String buildHtmlBody() {
        return String.format(
            "<!DOCTYPE html>\n" +
            "<html>\n" +
            "<head>\n" +
            "    <meta charset=\"UTF-8\">\n" +
            "    <style>\n" +
            "        body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #14212b; }\n" +
            "        .container { max-width: 600px; margin: 0 auto; padding: 20px; }\n" +
            "        .header { background-color: #10b981; color: white; padding: 24px; text-align: center; border-radius: 12px 12px 0 0; }\n" +
            "        .content { padding: 24px; background-color: #f5f8f7; border: 1px solid #e5eae8; border-top: none; border-radius: 0 0 12px 12px; }\n" +
            "        .alert { background: #fff7ed; border-left: 4px solid #d97706; padding: 12px 14px; margin: 16px 0; border-radius: 6px; }\n" +
            "        .footer { text-align: center; padding: 16px; color: #64748b; font-size: 12px; }\n" +
            "    </style>\n" +
            "</head>\n" +
            "<body>\n" +
            "    <div class=\"container\">\n" +
            "        <div class=\"header\">\n" +
            "            <h1 style=\"margin:0;font-size:22px;\">Password updated</h1>\n" +
            "        </div>\n" +
            "        <div class=\"content\">\n" +
            "            <p>Hello %s,</p>\n" +
            "            <p>Your CampusRCS account password was changed successfully.</p>\n" +
            "            <div class=\"alert\">If you did not make this change, contact campus support right away.</div>\n" +
            "            <p>Best regards,<br>The CampusRCS Team</p>\n" +
            "        </div>\n" +
            "        <div class=\"footer\">\n" +
            "            <p>&copy; Campus Resource Coordination System</p>\n" +
            "        </div>\n" +
            "    </div>\n" +
            "</body>\n" +
            "</html>",
            customerName
        );
    }

    @Override
    public String getEmailSubject() {
        return subject;
    }

    @Override
    public String getEmailTextBody() {
        return textBody;
    }

    @Override
    public String getEmailHtmlBody() {
        return htmlBody;
    }

    @Override
    public List<String> getAttachments() {
        return attachments;
    }

    @Override
    public List<String> getEmailTo() {
        return emailTo;
    }

    @Override
    public List<String> getEmailCc() {
        return emailCc;
    }

    @Override
    public List<String> getEmailBcc() {
        return emailBcc;
    }

    @Override
    public String getEmailFrom() {
        return emailFrom;
    }
}
