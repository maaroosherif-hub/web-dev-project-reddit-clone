import './Avatar.css';

// A round picture. With no picture, it shows the first letter of the name.
// size in pixels (default 32).
export function Avatar({ src, name = '?', size = 32 }) {
  const style = { width: size, height: size, fontSize: size / 2.2 };

  if (src) {
    return <img className="avatar" src={src} alt="" style={style} />;
  }
  return (
    <span className="avatar avatar-letter" style={style} aria-hidden="true">
      {name[0].toUpperCase()}
    </span>
  );
}
