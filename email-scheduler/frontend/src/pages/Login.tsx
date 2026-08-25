import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { loginWithGoogleIdToken } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
        <h1 className="text-2xl font-semibold text-center mb-6">Login</h1>

        <div className="flex justify-center [&>div]:!w-full">
          <GoogleLogin
            onSuccess={async (credentialResponse) => {
              if (!credentialResponse.credential) return;
              await loginWithGoogleIdToken(credentialResponse.credential);
              navigate("/dashboard");
            }}
            onError={() => console.error("Google login failed")}
            theme="filled_black"
            shape="pill"
            text="signin_with"
          />
        </div>

        <div className="flex items-center gap-3 my-6">
          <div className="h-px flex-1 bg-gray-200" />
          <span className="text-xs text-gray-400">or sign up through email</span>
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        {/* Visual only — spec: Google OAuth is the only real auth path. */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
          }}
          className="space-y-3"
        >
          <input
            type="email"
            placeholder="Email"
            disabled
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-400 bg-gray-50 cursor-not-allowed"
          />
          <input
            type="password"
            placeholder="Password"
            disabled
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-400 bg-gray-50 cursor-not-allowed"
          />
          <button
            type="submit"
            disabled
            className="w-full rounded-full bg-brand text-white font-medium py-2.5 opacity-50 cursor-not-allowed"
          >
            Login
          </button>
        </form>
      </div>
    </div>
  );
}