"use client";

import { useActionState } from "react";
import { submitContact } from "@/libs/contactAction";

export default function ContactForm({ updates = false }) {
    const [state, submit, pending] = useActionState(submitContact.bind(null, updates), null);
    const values = state?.values ?? {};
    return (
        <>
            <form action={submit}>
                {!updates && (
                    <div className="mb-3">
                        <label htmlFor="name" className="form-label">Full Name</label>
                        <input type="text" id="name" name="name" autoComplete="name" className="form-control" placeholder="John Doe" maxLength={150} defaultValue={values.name} required />
                    </div>
                )}
                <div className={updates ? undefined : "mb-3"}>
                    {!updates && <label htmlFor="contact-email" className="form-label">Email Address</label>}
                    <input type="email" id={updates ? "updates-email" : "contact-email"} name="email" autoComplete="email" className="form-control" placeholder={updates ? "Your Email" : "you@example.com"} maxLength={254} defaultValue={values.email} aria-label={updates ? "Email for updates" : undefined} required />
                </div>
                {!updates && (
                    <>
                        <div className="mb-3">
                            <label htmlFor="phone" className="form-label">Phone</label>
                            <input type="tel" id="phone" name="phone" autoComplete="tel" className="form-control" placeholder="+1 234 567 890" maxLength={50} defaultValue={values.phone} />
                        </div>
                        <div className="mb-3">
                            <label htmlFor="message" className="form-label">Message</label>
                            <textarea id="message" name="message" rows={4} className="form-control" placeholder="Tell us about your project..." maxLength={5000} defaultValue={values.message} required />
                        </div>
                    </>
                )}
                <button type="submit" className={updates ? undefined : "btn btn-primary w-100"} disabled={pending} aria-label={updates ? "Request email updates" : undefined}>
                    {!updates && <i className="bi bi-send me-2" />}
                    {pending ? "Sending…" : updates ? "Go" : "Send Message"}
                </button>
            </form>
            {state?.message && <p className={state.ok ? "text-success mt-2" : "text-danger mt-2"} role={state.ok ? "status" : "alert"}>{state.message}</p>}
        </>
    );
}
