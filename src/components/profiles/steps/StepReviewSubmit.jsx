export default function StepReviewSubmit({ data, prevStep, handleSubmit, submitting }) {
    return (
        <div>
            <h4>Step 4: Review & Submit</h4>
            <dl>
                <dt>Name</dt><dd>{[data.firstName, data.lastName].filter(Boolean).join(" ") || "Not provided"}</dd>
                <dt>Phone</dt><dd>{data.phone || "Not provided"}</dd>
                {data.roleSpecific?.farmName && <><dt>Farm</dt><dd>{data.roleSpecific.farmName}</dd></>}
                {data.roleSpecific?.farmLocation && <><dt>Farm location</dt><dd>{data.roleSpecific.farmLocation}</dd></>}
                {data.roleSpecific?.companyName && <><dt>Company</dt><dd>{data.roleSpecific.companyName}</dd></>}
                {data.roleSpecific?.investmentAmount && <><dt>Investment amount</dt><dd>{data.roleSpecific.investmentAmount}</dd></>}
                {data.documents.length > 0 && <><dt>Selected documents</dt><dd>{data.documents.map(({ name }) => name).join(", ")}</dd></>}
            </dl>
            <div className="d-flex gap-2">
                <button className="btn btn-secondary" onClick={prevStep}>
                    Back
                </button>
                <button className="btn btn-success" onClick={handleSubmit} disabled={submitting}>
                    Submit Profile
                </button>
            </div>
        </div>
    );
}
