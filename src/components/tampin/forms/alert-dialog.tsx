import * as BaseForm from "@/components/tampin/forms/base";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/tampin/forms/ui/alert-dialog";

export const {
  withForm,
  withFieldGroup,
  useTypedAppFormContext,
  useAppForm,
  extendForm,
} = BaseForm.extendForm({
  formComponents: {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogMedia,
    AlertDialogOverlay,
    AlertDialogTrigger,
  },
});
