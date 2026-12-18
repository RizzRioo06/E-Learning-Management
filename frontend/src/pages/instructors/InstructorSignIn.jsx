import AuthForm from '../../components/AuthForm';
export default function InstructorSignIn() { return <AuthForm userType="instructor" title="Welcome back." subtitle="Share what you know. Help someone take their next step." redirectPath="/instructor/dashboard" signUpPath="/instructor/signup"/>; }
