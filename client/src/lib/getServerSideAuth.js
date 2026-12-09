import { verify } from 'jsonwebtoken';
import cookie from 'cookie';

export async function getServerSideProps(context) {
  const { req } = context;
  const cookies = cookie.parse(req.headers.cookie || '');
  const token = cookies.token || '';

  try {
    const secret = process.env.JWT_SECRET || process.env.SUPABASE_JWT_SECRET;
    const decoded = verify(token, secret);
    return {
      props: {
        userId: decoded.id, 
      },
    };
  } catch (err) {
    return {
      redirect: {
        destination: '/login',
        permanent: false,
      },
    };
  }
}
