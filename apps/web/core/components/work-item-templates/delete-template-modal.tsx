/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// LEFTEQ fork: Work Item Templates feature.

import { useState } from "react";
import { observer } from "mobx-react";
import { useParams } from "next/navigation";
// plane imports
import { useTranslation } from "@plane/i18n";
import { TOAST_TYPE, setToast } from "@plane/propel/toast";
import { AlertModalCore } from "@plane/ui";
// hooks
import { useWorkItemTemplate } from "@/hooks/store/use-work-item-template";
// services
import type { TWorkItemTemplate } from "@/services/work-item-template.service";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  data: TWorkItemTemplate | null;
};

export const DeleteTemplateModal = observer(function DeleteTemplateModal(props: Props) {
  const { isOpen, onClose, data } = props;
  // router
  const { workspaceSlug, projectId } = useParams();
  // i18n
  const { t } = useTranslation();
  // store hooks
  const { deleteTemplate } = useWorkItemTemplate();
  // states
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  const handleClose = () => {
    onClose();
    setIsDeleteLoading(false);
  };

  const handleDeletion = async () => {
    if (!workspaceSlug || !projectId || !data) return;

    setIsDeleteLoading(true);

    await deleteTemplate(workspaceSlug.toString(), projectId.toString(), data.id)
      .then(() => {
        setToast({
          type: TOAST_TYPE.SUCCESS,
          title: "Success!",
          message: t("project_settings.templates.toast.delete_success"),
        });
        handleClose();
      })
      .catch((err) => {
        setIsDeleteLoading(false);
        const error = err?.error || t("project_settings.templates.toast.error");
        setToast({
          type: TOAST_TYPE.ERROR,
          title: "Error!",
          message: error,
        });
      });
  };

  return (
    <AlertModalCore
      handleClose={handleClose}
      handleSubmit={handleDeletion}
      isSubmitting={isDeleteLoading}
      isOpen={isOpen}
      title={t("project_settings.templates.edit_template")}
      content={
        <>
          {t("project_settings.templates.delete_confirm")}{" "}
          <span className="font-medium text-primary">{data?.name}</span>?
        </>
      }
    />
  );
});
