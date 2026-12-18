export function signInErrorMessage(error) {
  if (!error?.response) {
    return 'We couldn’t reach LearnHub. Check your connection and try again in a moment.';
  }
  if (error.response.status >= 500) {
    return 'LearnHub is having trouble signing you in. Please try again in a moment.';
  }
  const message = error.response.data?.message;
  return typeof message === 'string' && message.trim()
    ? message
    : 'We couldn’t sign you in. Check your email and password, then try again.';
}
