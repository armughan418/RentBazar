import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Phone,
  User,
  Upload,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import VerificationTimeline from "../verification/VerificationTimeline";
import { registerUser, uploadImage } from "../../lib/api";
import { notifyToast } from "../../lib/toast";
import BrandedPageLayout from "../BrandedPageLayout";

const passwordRule = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{7,}$/;
export default function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [profilePreview, setProfilePreview] = useState("");
  const [idCardFrontPreview, setIdCardFrontPreview] = useState("");
  const [idCardBackPreview, setIdCardBackPreview] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    age: "",
    gender: "",
    email: "",
    phoneNo: "",
    cnicNo: "",
    homeAddress: "",
    idCardFront: "",
    idCardBack: "",
    profilePicture: "",
    password: "",
    confirmPassword: "",
  });
  const navigate = useNavigate();

  const reportValidationError = (message) => {
    notifyToast("error", message);
  };

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleFile = async (event, fieldName, setPreview, imageType) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      reportValidationError("Each image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setPreview(URL.createObjectURL(file));
    setForm((current) => ({ ...current, [fieldName]: "" }));
    setPendingUploads((count) => count + 1);

    try {
      const result = await uploadImage(file, imageType);
      setForm((current) => ({ ...current, [fieldName]: result.imageUrl }));
    } catch {
      // Upload failures are displayed through the shared toast provider.
    } finally {
      setPendingUploads((count) => count - 1);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const normalizedForm = {
      ...form,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phoneNo: form.phoneNo.trim(),
      cnicNo: form.cnicNo.trim(),
      homeAddress: form.homeAddress.trim(),
      gender: form.gender.trim(),
      password: form.password,
      confirmPassword: form.confirmPassword,
    };

    const missingRequiredField = Object.entries({
      firstName: normalizedForm.firstName,
      lastName: normalizedForm.lastName,
      age: normalizedForm.age,
      gender: normalizedForm.gender,
      email: normalizedForm.email,
      phoneNo: normalizedForm.phoneNo,
      cnicNo: normalizedForm.cnicNo,
      homeAddress: normalizedForm.homeAddress,
      profilePicture: form.profilePicture,
      idCardFront: form.idCardFront,
      idCardBack: form.idCardBack,
      password: normalizedForm.password,
      confirmPassword: normalizedForm.confirmPassword,
    }).some(([, value]) => !value || (typeof value === "string" && !value.trim()));

    if (missingRequiredField) {
      reportValidationError("All required registration fields must be provided.");
      return;
    }

    const age = Number(normalizedForm.age);

    if (age < 18 || age > 100) {
      reportValidationError("Age must be between 18 and 100.");
      return;
    }
    if (!form.profilePicture) {
      reportValidationError("A profile picture is required.");
      return;
    }
    if (!/^\d{13}$/.test(normalizedForm.cnicNo)) {
      reportValidationError("CNIC number must contain exactly 13 digits.");
      return;
    }
    if (!form.idCardFront || !form.idCardBack) {
      reportValidationError("CNIC front and back pictures are required.");
      return;
    }
    if (!passwordRule.test(normalizedForm.password)) {
      reportValidationError(
        "Password must include uppercase, lowercase, number, special character, and 7+ characters.",
      );
      return;
    }
    if (normalizedForm.password !== normalizedForm.confirmPassword) {
      reportValidationError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const registrationData = {
        ...normalizedForm,
        age: Number(normalizedForm.age),
      };
      delete registrationData.confirmPassword;
      const result = await registerUser(registrationData);
      const pendingRegistration = {
        challengeToken: result.challengeToken,
        phoneNo: result.phoneNo,
        resendAt: result.resendAt,
      };
      sessionStorage.setItem(
        "rentbazarPhoneRegistration",
        JSON.stringify(pendingRegistration),
      );
      sessionStorage.setItem(
        "rentbazarRegistration",
        JSON.stringify({ email: form.email, phoneNo: result.phoneNo }),
      );
      navigate("/verify/phone");
    } catch {
      // API failures are displayed through the shared toast provider.
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BrandedPageLayout
      eyebrow="Join the community"
      title="Find more. Own less."
      description="Create your account and make everyday renting simple, trusted, and convenient."
    >
        <section className="mx-auto w-full max-w-[560px] rounded-[24px] border border-[#E6EBF3] border-t-4 border-t-[#22B24C] bg-white px-5 py-6 shadow-[0_24px_70px_rgba(10,31,92,0.10)] sm:px-8 sm:py-8">
          <div className="mb-7">
            <VerificationTimeline currentStep={1} />
          </div>
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#0B3D91]">
                New member
              </p>
              <h2 className="text-[26px] font-extrabold tracking-[-0.04em] text-[#0A1F5C] sm:text-3xl">
                Create account
              </h2>
              <p className="mt-2 text-sm text-[#64748B]">
                Start your secure rental journey.
              </p>
            </div>
            <Link
              to="/"
              aria-label="Back to login"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] text-[#0B3D91] transition hover:border-[#0B3D91] hover:bg-[#E8EEFF]"
            >
              <ArrowLeft size={17} />
            </Link>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="flex items-center gap-4 rounded-xl border border-dashed border-[#CBD7EB] bg-[#F7F9FD] p-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E8EEFF] text-[#0B3D91]">
                {profilePreview ? (
                  <img
                    src={profilePreview}
                    alt="Profile preview"
                    className="h-full w-full object-cover"
                    required
                  />
                ) : (
                  <User size={23} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#0A1F5C]">
                  Profile Picture
                </p>
                <p className="mt-1 truncate text-xs text-[#71809A]">
                  {form.profilePicture
                    ? "Uploaded to Cloudinary"
                    : "JPG, PNG or WEBP"}
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#EAF7EE] px-3 py-2 text-xs font-bold text-[#177A35] transition hover:bg-[#DDF3E3]">
                <Upload size={14} /> Upload
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) =>
                    handleFile(
                      event,
                      "profilePicture",
                      setProfilePreview,
                      "profile",
                    )
                  }
                  required
                  className="sr-only"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                label="First Name"
                name="firstName"
                placeholder="First name"
                value={form.firstName}
                onChange={updateField}
                required
                icon={<User size={16} />}
              />
              <InputField
                label="Last Name"
                name="lastName"
                placeholder="Last name"
                value={form.lastName}
                onChange={updateField}
                required
                icon={<User size={16} />}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                label="Age"
                name="age"
                type="number"
                min="18"
                max="100"
                placeholder="18 - 100"
                value={form.age}
                onChange={updateField}
                required
              />
              <InputField
                label="Phone Number"
                name="phoneNo"
                type="tel"
                inputMode="tel"
                maxLength="16"
                placeholder="+923001234567 or 03XXXXXXXXX"
                value={form.phoneNo}
                onChange={updateField}
                required
                icon={<Phone size={16} />}
              />
            </div>
            <SelectField
              label="Gender"
              name="gender"
              value={form.gender}
              onChange={updateField}
              required
              options={[
                ["", "Select your gender", { disabled: true }],
                ["male", "Male"],
                ["female", "Female"],
                ["other", "Other"],
              ]}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                label="CNIC Number"
                name="cnicNo"
                inputMode="numeric"
                maxLength="13"
                placeholder="13 digit CNIC"
                value={form.cnicNo}
                onChange={updateField}
                required
              />
              <InputField
                label="Address"
                name="homeAddress"
                placeholder="Your home address"
                value={form.homeAddress}
                onChange={updateField}
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <DocumentField
                label="ID Card Front"
                preview={idCardFrontPreview}
                uploaded={Boolean(form.idCardFront)}
                onChange={(event) =>
                  handleFile(
                    event,
                    "idCardFront",
                    setIdCardFrontPreview,
                    "idCard",
                  )
                }
              />
              <DocumentField
                label="ID Card Back"
                preview={idCardBackPreview}
                uploaded={Boolean(form.idCardBack)}
                onChange={(event) =>
                  handleFile(
                    event,
                    "idCardBack",
                    setIdCardBackPreview,
                    "idCard",
                  )
                }
              />
            </div>
            <InputField
              label="Email Address"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={updateField}
              required
              icon={<Mail size={16} />}
            />
            <PasswordField
              label="Password"
              name="password"
              value={form.password}
              onChange={updateField}
              show={showPassword}
              toggle={() => setShowPassword((value) => !value)}
            />
            <PasswordField
              label="Confirm Password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={updateField}
              show={showConfirmPassword}
              toggle={() => setShowConfirmPassword((value) => !value)}
            />

            <button
              type="submit"
              disabled={isSubmitting || pendingUploads > 0}
              className="group flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3D91] text-sm font-bold text-white shadow-[0_10px_24px_rgba(11,61,145,0.24)] transition hover:brightness-110 focus:outline-none focus:ring-4 focus:ring-[#0B3D91]/20 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {pendingUploads > 0
                ? "Uploading images..."
                : isSubmitting
                  ? "Creating account..."
                  : "Create Account"}{" "}
              <ArrowRight
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#64748B]">
            Already have an account?{" "}
            <Link
              to="/"
              className="font-bold text-[#0B3D91] hover:underline"
            >
              Log in
            </Link>
          </p>
        </section>
    </BrandedPageLayout>
  );
}

function InputField({ label, icon, required, ...props }) {
  return (
    <div>
      <label
        htmlFor={props.name}
        className="mb-2 block text-[13px] font-semibold text-[#0A1F5C]"
      >
        {label}
      </label>
      <div className="flex h-[48px] items-center rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] transition focus-within:border-[#0B3D91] focus-within:ring-2 focus-within:ring-[#0B3D91]/20">
        {icon && <span className="ml-3 text-[#0B3D91]">{icon}</span>}
        <input
          id={props.name}
          required={required}
          {...props}
          className="w-full min-w-0 bg-transparent px-3 py-3 text-sm text-[#111827] outline-none placeholder:text-[#8A94A6]"
        />
      </div>
    </div>
  );
}

function DocumentField({ label, preview, uploaded, onChange }) {
  return (
    <div>
      <label className="mb-2 block text-[13px] font-semibold text-[#0A1F5C]">
        {label}
      </label>
      <label className="flex h-[4.5rem] cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#CBD7EB] bg-[#F7F9FD] px-3 transition hover:border-[#0B3D91]">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E8EEFF] text-[#0B3D91]">
          {preview ? (
            <img
              src={preview}
              alt={`${label} preview`}
              className="h-full w-full object-cover"
            />
          ) : (
            <Upload size={17} />
          )}
        </span>
        <span className="min-w-0 truncate text-xs font-semibold text-[#64748B]">
          {uploaded
            ? "Uploaded to Cloudinary"
            : preview
              ? "Uploading image..."
              : "Upload image"}
        </span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={onChange}
          required
          className="sr-only"
        />
      </label>
    </div>
  );
}

function SelectField({
  label,
  name,
  value,
  onChange,
  required,
  options,
  disabled,
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-[13px] font-semibold text-[#0A1F5C]"
      >
        {label}
      </label>
      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
        className="w-full rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] px-3 py-3 text-sm text-[#111827] outline-none transition focus:border-[#0B3D91] focus:ring-2 focus:ring-[#0B3D91]/20 disabled:cursor-not-allowed disabled:bg-[#eef3f6] disabled:text-[#8da0ad]"
      >
        {options.map(([optionValue, optionLabel, optionProps]) => (
          <option key={optionValue} value={optionValue} {...optionProps}>
            {optionLabel}
          </option>
        ))}
      </select>
    </div>
  );
}

function PasswordField({ label, name, value, onChange, show, toggle }) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-[13px] font-semibold text-[#0A1F5C]"
      >
        {label}
      </label>
      <div className="flex h-[48px] items-center rounded-xl border border-[#E1E6EF] bg-[#F3F5F9] transition focus-within:border-[#0B3D91] focus-within:ring-2 focus-within:ring-[#0B3D91]/20">
        <LockKeyhole className="ml-3 h-4 w-4 shrink-0 text-[#0B3D91]" />
        <input
          id={name}
          name={name}
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder="At least 7 characters"
          required
          className="w-full min-w-0 bg-transparent px-3 py-3 text-sm text-[#111827] outline-none placeholder:text-[#8A94A6]"
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={
            show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`
          }
          className="mr-3 text-[#71809A] hover:text-[#0B3D91]"
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}
