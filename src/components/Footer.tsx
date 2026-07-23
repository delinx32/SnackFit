export default function Footer() {
  const dateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <div className="app-footer">
      SnackFit · Exercise Snacking for Remote Work · {dateStr}
    </div>
  );
}
