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
    <main className="min-h-screen overflow-hidden bg-[#eef8f8] text-[#12375d] lg:grid lg:grid-cols-[1.08fr_0.92fr]">
      <section className="relative hidden min-h-screen overflow-hidden px-16 py-12 lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -left-28 -top-32 h-72 w-72 rounded-full border-[1.4rem] border-[#1cb7ad]/20" />
        <div className="pointer-events-none absolute -bottom-52 -left-36 h-[30rem] w-[30rem] rounded-full border-[1.8rem] border-[#2acb9f]/30 bg-[#e5fbf2]" />
        <div className="pointer-events-none absolute -right-40 top-[-8rem] h-72 w-72 rounded-full border-[1.4rem] border-[#39d6a1]/35" />

        <Link to="/" className="relative z-10 flex w-fit items-center gap-2">
          <img
            src="/images/logo.png"
            alt="RentBazar"
            className="h-14 w-14 object-contain"
          />
          <span className="text-3xl font-extrabold tracking-[-0.06em]">
            Rent<span className="text-[#12b88d]">Bazar</span>
          </span>
        </Link>
        <p className="relative z-10 mt-5 pl-16 text-xs font-semibold tracking-[0.16em] text-[#12a982]">
          YOUR SPACE. YOUR CHOICE.
        </p>
        <img
          src="/images/tech-travel.png"
          alt="Rentable items"
          className="relative z-10 mx-auto mt-8 w-full max-h-[24rem] max-w-[34rem] object-contain drop-shadow-[0_20px_24px_rgba(22,82,98,0.18)]"
        />

        <div className="relative z-10 mt-8 max-w-xl">
          <p className="mb-5 text-sm font-bold uppercase tracking-[0.18em] text-[#12a982]">
            Join the community
          </p>
          <h1 className="text-6xl font-extrabold leading-[0.98] tracking-[-0.06em]">
            Find more.
            <span className="mt-2 block text-[#12b88d]">Own less.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-[#617b8e]">
            Create your account and make everyday renting simple, trusted, and
            convenient.
          </p>
        </div>
      </section>

      <section className="relative flex min-h-screen items-center justify-center bg-[#f4fbff] px-5 py-8 sm:px-10 lg:px-16">
        <div className="pointer-events-none absolute -bottom-32 -left-28 h-64 w-64 rounded-full border border-[#9be6d1]/50" />
        <div className="relative z-10 w-full max-w-[35rem] rounded-[1.5rem] bg-white px-6 py-7 shadow-[0_18px_50px_rgba(36,103,137,0.12)] sm:px-9 sm:py-8">
          <div className="mb-7">
            <VerificationTimeline currentStep={1} />
          </div>
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#08a875]">
                New member
              </p>
              <h2 className="text-3xl font-extrabold tracking-[-0.04em] text-[#12375d]">
                Create account
              </h2>
              <p className="mt-2 text-sm text-[#71869a]">
                Start your secure rental journey.
              </p>
            </div>
            <Link
              to="/"
              aria-label="Back to login"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d8e3ed] text-[#52718a] transition hover:border-[#08a875] hover:text-[#08a875]"
            >
              <ArrowLeft size={17} />
            </Link>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="flex items-center gap-4 rounded-xl border border-dashed border-[#bcd3df] bg-[#f7fbfd] p-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e1f6ee] text-[#08a875]">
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
                <p className="text-sm font-bold text-[#23415f]">
                  Profile Picture
                </p>
                <p className="mt-1 truncate text-xs text-[#7c91a4]">
                  {form.profilePicture
                    ? "Uploaded to Cloudinary"
                    : "JPG, PNG or WEBP"}
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#e4f7ef] px-3 py-2 text-xs font-bold text-[#078b68] transition hover:bg-[#d4f1e5]">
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
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0879c9] to-[#18bf6f] text-sm font-bold text-white shadow-lg shadow-[#129b9d]/20 transition hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#18a98a]/20"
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

          <p className="mt-6 text-center text-sm text-[#6e8292]">
            Already have an account?{" "}
            <Link
              to="/"
              className="font-bold text-[#08a875] hover:text-[#087b61]"
            >
              Log in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

function InputField({ label, icon, required, ...props }) {
  return (
    <div>
      <label
        htmlFor={props.name}
        className="mb-2 block text-xs font-bold text-[#23415f]"
      >
        {label}
      </label>
      <div className="flex items-center rounded-lg border border-[#d8e3ed] bg-white transition focus-within:border-[#1ca88f] focus-within:ring-4 focus-within:ring-[#1ca88f]/10">
        {icon && <span className="ml-3 text-[#7c91a4]">{icon}</span>}
        <input
          id={props.name}
          required={required}
          {...props}
          className="w-full min-w-0 bg-transparent px-3 py-3 text-xs text-[#12375d] outline-none placeholder:text-[#a2b2c0]"
        />
      </div>
    </div>
  );
}

function DocumentField({ label, preview, uploaded, onChange }) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold text-[#23415f]">
        {label}
      </label>
      <label className="flex h-[4.5rem] cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[#bcd3df] bg-[#f7fbfd] px-3 transition hover:border-[#1ca88f]">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#e1f6ee] text-[#08a875]">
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
        <span className="min-w-0 truncate text-xs font-semibold text-[#52718a]">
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
        className="mb-2 block text-xs font-bold text-[#23415f]"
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
        className="w-full rounded-lg border border-[#d8e3ed] bg-white px-3 py-3 text-xs text-[#12375d] outline-none transition focus:border-[#1ca88f] focus:ring-4 focus:ring-[#1ca88f]/10 disabled:cursor-not-allowed disabled:bg-[#eef3f6] disabled:text-[#8da0ad]"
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
        className="mb-2 block text-xs font-bold text-[#23415f]"
      >
        {label}
      </label>
      <div className="flex items-center rounded-lg border border-[#d8e3ed] bg-white transition focus-within:border-[#1ca88f] focus-within:ring-4 focus-within:ring-[#1ca88f]/10">
        <LockKeyhole className="ml-3 h-4 w-4 shrink-0 text-[#7c91a4]" />
        <input
          id={name}
          name={name}
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder="At least 7 characters"
          required
          className="w-full min-w-0 bg-transparent px-3 py-3 text-xs text-[#12375d] outline-none placeholder:text-[#a2b2c0]"
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={
            show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`
          }
          className="mr-3 text-[#7c91a4] hover:text-[#0785b5]"
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}
