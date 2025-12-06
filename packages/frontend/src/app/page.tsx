export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mt-20">
          Auth Workspace Core
        </h1>
        <p className="mt-4 text-lg text-gray-600">
          Authentication and collaboration fundamentals
        </p>
        <div className="mt-8 space-x-4">
          <a
            href="/auth/signin"
            className="inline-block bg-indigo-600 text-white px-6 py-3 rounded-md font-medium hover:bg-indigo-700"
          >
            Sign In
          </a>
          <a
            href="/auth/signup"
            className="inline-block bg-white text-indigo-600 px-6 py-3 rounded-md font-medium border border-indigo-600 hover:bg-indigo-50"
          >
            Sign Up
          </a>
        </div>
      </div>
    </div>
  )
}