import NoteForm from "@/components/admin/NoteForm";

export default function NewNotePage() {
  return (
    <div>
      <h1 className="font-cormorant text-3xl text-heading mb-6">
        Tambah Note Baru
      </h1>
      <NoteForm />
    </div>
  );
}
