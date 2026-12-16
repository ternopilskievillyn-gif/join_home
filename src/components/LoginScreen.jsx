export default function LoginScreen({ user, onSignIn, onSignOut }) {
  return (
    <main className="center">
      <h1>Inventário da Casa</h1>
      {!user ? (
        <button className="btn primary big" onClick={onSignIn}>Entrar com Google</button>
      ) : (
        <>
          <p>Acesso negado para {user.email}.</p>
          <p>Se esta é a sua conta, coloque este UID em <code>VITE_OWNER_UID</code> e nas regras do Firestore:</p>
          <code className="uid">{user.uid}</code>
          <button className="btn" onClick={onSignOut}>Sair</button>
        </>
      )}
    </main>
  )
}
