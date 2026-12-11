export default function Avatar({ user, size = 44 }) {
  const style = { width: size, height: size, fontSize: size * 0.42 };
  if (user?.avatar) return <img className="avatar" style={style} src={user.avatar} alt="" />;
  return <span className="avatar fallback" style={style} aria-hidden="true">{(user?.name || '?')[0].toUpperCase()}</span>;
}
