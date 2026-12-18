import AuthForm from '../../components/AuthForm';
export default function StudentSignIn() { return <AuthForm userType="student" title="Good to see you again." subtitle="Your next lesson is waiting. Let’s get back to it." redirectPath="/my-courses" signUpPath="/student/signup"/>; }
