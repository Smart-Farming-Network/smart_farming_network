"use client";

import { useRef, useState, useTransition } from "react";
import { submitSfmInterest } from "@/libs/sfmInterestAction";
import { interestCategories, partnerInterests, volunteerAreas, waysToJoin } from "./content";
import styles from "./movement.module.css";

function Field({ id, label, required, hint, textarea, ...props }) {
    const Control = textarea ? "textarea" : "input";
    return (
        <div className={textarea ? styles.formWide : undefined}>
            <label htmlFor={id} className="form-label">
                {label}{required ? <span aria-hidden="true"> *</span> : <span className={styles.optional}> (optional)</span>}
            </label>
            <Control id={id} name={id} className="form-control" required={required} rows={textarea ? 3 : undefined} {...props} />
            {hint && <div className="form-text">{hint}</div>}
        </div>
    );
}

function Choices({ legend, name, options }) {
    return (
        <fieldset className={styles.choices}>
            <legend className="form-label">{legend}<span aria-hidden="true"> *</span></legend>
            {options.map((option) => (
                <label key={option} className={styles.check}>
                    <input type="checkbox" name={name} value={option} />
                    <span>{option}</span>
                </label>
            ))}
        </fieldset>
    );
}

export default function GetInvolved() {
    const dialogRef = useRef(null);
    const [category, setCategory] = useState("member");
    const [result, setResult] = useState(null);
    const [pending, startTransition] = useTransition();
    const isPartner = category === "investor" || category === "partner";

    function open(nextCategory) {
        setCategory(nextCategory);
        setResult(null);
        dialogRef.current?.showModal();
    }

    function close() {
        dialogRef.current?.close();
    }

    // A fresh form is mounted after a successful submission; a cancelled one keeps its values.
    function handleClose() {
        setResult(null);
    }

    // At least one checkbox in a group must be ticked; native "required" can't express that.
    function checkGroup(event) {
        const group = event.currentTarget;
        const boxes = group.querySelectorAll("input[type=checkbox]");
        const anyChecked = [...boxes].some((box) => box.checked);
        boxes[0]?.setCustomValidity(anyChecked ? "" : "Please select at least one option.");
    }

    function handleSubmit(event) {
        event.preventDefault();
        const form = event.currentTarget;
        for (const group of form.querySelectorAll("fieldset[data-group]")) checkGroup({ currentTarget: group });
        if (!form.reportValidity()) return;
        const data = new FormData(form);
        startTransition(async () => {
            const response = await submitSfmInterest(data).catch(() => ({
                ok: false, message: "We could not send your submission. Please try again.",
            }));
            setResult(response);
        });
    }

    return (
        <>
            <div className={styles.twoColumns}>
                {waysToJoin.map(({ title, paragraphs, action, category: cardCategory }) => (
                    <article key={title} className={`${styles.card} ${styles.joinCard}`}>
                        <h3>{title}</h3>
                        {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                        <button type="button" className={styles.button} onClick={() => open(cardCategory)}>{action}</button>
                    </article>
                ))}
            </div>

            <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="sfm-form-title" onClose={handleClose}>
                <div className={styles.dialogHeader}>
                    <h2 id="sfm-form-title">Expression of Interest</h2>
                    <button type="button" className="btn-close" aria-label="Close" onClick={close} />
                </div>

                {result?.ok ? (
                    <div className={styles.dialogBody} role="status">
                        <h3>Thank you for your interest in SFM</h3>
                        <p>Your submission has been received. We have sent a confirmation to your email, and the SFM coordination team will be in touch.</p>
                        <p>Together, we can build a smarter, stronger and more prosperous agricultural future for Africa.</p>
                        <button type="button" className={styles.button} onClick={close}>Close</button>
                    </div>
                ) : (
                    <form className={styles.dialogBody} onSubmit={handleSubmit} noValidate>
                        {/* Spam trap. The name must not look like a real field, or browser autofill fills it and real submissions are dropped. */}
                        <div className={styles.honeypot} aria-hidden="true">
                            <input type="text" name="sfm_hp_x7" tabIndex={-1} autoComplete="off" defaultValue="" />
                        </div>

                        <fieldset className={styles.formSection}>
                            <legend>How would you like to engage with SFM?</legend>
                            <div className={styles.categoryOptions}>
                                {Object.entries(interestCategories).map(([value, label]) => (
                                    <label key={value} className={`${styles.check} ${styles.categoryOption}`}>
                                        <input
                                            type="radio" name="category" value={value}
                                            checked={category === value} onChange={() => setCategory(value)}
                                        />
                                        <span>{label}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        <fieldset className={styles.formSection}>
                            <legend>Personal / organisation information</legend>
                            <div className={styles.formGrid}>
                                <Field id="fullName" label="Full name" required autoComplete="name" maxLength={150} />
                                <Field id="organisation" label="Organisation / company" required={category === "partner"} autoComplete="organization" maxLength={200} />
                                <Field id="email" label="Email address" required type="email" autoComplete="email" maxLength={254} />
                                <Field id="phone" label="Phone / WhatsApp number" required type="tel" autoComplete="tel" maxLength={50} />
                                <Field id="country" label="Country" required autoComplete="country-name" maxLength={100} />
                                <Field id="location" label="State / city" required autoComplete="address-level1" maxLength={150} />
                                <Field id="occupation" label="Current occupation / professional background" required textarea rows={2} maxLength={300} />
                            </div>
                        </fieldset>

                        {category === "volunteer" && (
                            <fieldset className={styles.formSection}>
                                <legend>Area of interest</legend>
                                <div data-group="" className={styles.formWide} onChange={checkGroup}>
                                    <Choices legend="Where would you like to help?" name="volunteerAreas" options={volunteerAreas} />
                                </div>
                            </fieldset>
                        )}
                        {category === "ambassador" && (
                            <fieldset className={styles.formSection}>
                                <legend>Area of interest</legend>
                                <div className={styles.formGrid}>
                                    <Field id="representRegion" label="State / country you wish to represent" required maxLength={200} />
                                    <Field id="network" label="Describe any existing network or community you can mobilise" textarea maxLength={2000} />
                                </div>
                            </fieldset>
                        )}
                        {isPartner && (
                            <fieldset className={styles.formSection}>
                                <legend>Area of interest</legend>
                                <div data-group="" className={styles.formWide} onChange={checkGroup}>
                                    <Choices legend="Nature of interest" name="partnerInterests" options={partnerInterests} />
                                </div>
                            </fieldset>
                        )}

                        <fieldset className={styles.formSection}>
                            <legend>Motivation and experience</legend>
                            <div className={styles.formGrid}>
                                <Field id="motivation" label="Why would you like to be part of the Smart Farmers Movement?" required textarea maxLength={3000} />
                                <Field
                                    id="contribution" textarea maxLength={3000} required={category !== "member"}
                                    label={isPartner
                                        ? "Briefly describe your proposed contribution or area of collaboration"
                                        : "What skills, experience, resources or networks can you contribute?"}
                                />
                                <Field id="profileLink" label="Website / social media profile" type="url" placeholder="https://" maxLength={300} />
                            </div>
                        </fieldset>

                        <label className={`${styles.check} ${styles.consent}`}>
                            <input type="checkbox" name="consent" value="yes" required />
                            <span>
                                I confirm that the information provided is accurate, that I am expressing genuine interest in the vision and objectives of the Smart Farmers Movement, and I agree to be contacted by the SFM coordination team.
                            </span>
                        </label>

                        {result && !result.ok && <p className="text-danger" role="alert">{result.message}</p>}

                        <div className={styles.dialogActions}>
                            <button type="button" className={styles.secondaryAction} onClick={close}>Cancel</button>
                            <button type="submit" className={styles.button} disabled={pending}>{pending ? "Sending…" : "Submit"}</button>
                        </div>
                    </form>
                )}
            </dialog>
        </>
    );
}
