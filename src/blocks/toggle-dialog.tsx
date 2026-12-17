import { useAppForm } from "@/components/tampin/forms/alert-dialog";

export function ToggleDialog() {
  const form = useAppForm({
    onSubmit() {
      console.log("submit");
    },
  });
  return (
    <form.AppForm>
      <form.AlertDialog>
        <form.AlertDialogContent>
          <form.AlertDialogHeader>
            <form.AlertDialogTitle>
              Are you absolutely sure?
            </form.AlertDialogTitle>
            <form.AlertDialogDescription>
              This action cannot be undone. This will permanently delete your
              account and remove your data from our servers.
            </form.AlertDialogDescription>
          </form.AlertDialogHeader>
          <form.AlertDialogFooter>
            <form.AlertDialogCancel>Cancel</form.AlertDialogCancel>
            <form.AlertDialogAction>Continue</form.AlertDialogAction>
          </form.AlertDialogFooter>
        </form.AlertDialogContent>
      </form.AlertDialog>
    </form.AppForm>
  );
}
