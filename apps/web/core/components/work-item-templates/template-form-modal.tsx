/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// LEFTEQ fork: Work Item Templates feature.

import { useRef, useState } from "react";
import { observer } from "mobx-react";
import { useParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
// plane imports
import type { EditorRefApi } from "@plane/editor";
import { useTranslation } from "@plane/i18n";
import { Button } from "@plane/propel/button";
import { TOAST_TYPE, setToast } from "@plane/propel/toast";
import type { TIssuePriorities } from "@plane/types";
import { EFileAssetType } from "@plane/types";
import { EModalPosition, EModalWidth, Input, ModalCore } from "@plane/ui";
// components
import { RichTextEditor } from "@/components/editor/rich-text";
import { MemberDropdown } from "@/components/dropdowns/member/dropdown";
import { PriorityDropdown } from "@/components/dropdowns/priority";
import { StateDropdown } from "@/components/dropdowns/state/dropdown";
import { IssueLabelSelect } from "@/components/issues/select";
// hooks
import { useEditorAsset } from "@/hooks/store/use-editor-asset";
import { useWorkItemTemplate } from "@/hooks/store/use-work-item-template";
import { useWorkspace } from "@/hooks/store/use-workspace";
// services
import type { TWorkItemTemplate } from "@/services/work-item-template.service";
import { WorkspaceService } from "@/services/workspace.service";

const workspaceService = new WorkspaceService();

type TFormValues = {
  name: string;
  default_title: string;
  description_html: string;
  priority: TIssuePriorities;
  state_id: string;
  label_ids: string[];
  assignee_ids: string[];
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  data?: TWorkItemTemplate | null;
};

export const TemplateFormModal = observer(function TemplateFormModal(props: Props) {
  const { isOpen, onClose, projectId, data } = props;
  // router
  const { workspaceSlug } = useParams();
  // i18n
  const { t } = useTranslation();
  // refs
  const editorRef = useRef<EditorRefApi>(null);
  // store hooks
  const { createTemplate, updateTemplate } = useWorkItemTemplate();
  const { getWorkspaceBySlug } = useWorkspace();
  const { uploadEditorAsset, duplicateEditorAsset } = useEditorAsset();
  // derived values
  const workspaceId = getWorkspaceBySlug(workspaceSlug?.toString())?.id ?? "";
  const isUpdating = !!data?.id;
  // description json is captured separately since the editor emits both json + html
  const [descriptionJSON, setDescriptionJSON] = useState<object>(data?.description ?? {});

  // form
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TFormValues>({
    defaultValues: {
      name: data?.name ?? "",
      default_title: data?.default_title ?? "",
      description_html: data?.description_html ?? "<p></p>",
      priority: data?.priority ?? "none",
      state_id: data?.state ?? "",
      label_ids: data?.default_labels ?? [],
      assignee_ids: data?.default_assignees ?? [],
    },
  });

  const handleFormSubmit = async (formData: TFormValues) => {
    if (!workspaceSlug || !projectId) return;

    const payload: Partial<TWorkItemTemplate> = {
      name: formData.name,
      default_title: formData.default_title,
      description: descriptionJSON,
      description_html: formData.description_html ?? "<p></p>",
      priority: formData.priority,
      state: formData.state_id || null,
      default_labels: formData.label_ids,
      default_assignees: formData.assignee_ids,
    };

    try {
      if (isUpdating && data) {
        await updateTemplate(workspaceSlug.toString(), projectId, data.id, payload);
        setToast({
          type: TOAST_TYPE.SUCCESS,
          title: "Success!",
          message: t("project_settings.templates.toast.update_success"),
        });
      } else {
        await createTemplate(workspaceSlug.toString(), projectId, payload);
        setToast({
          type: TOAST_TYPE.SUCCESS,
          title: "Success!",
          message: t("project_settings.templates.toast.create_success"),
        });
      }
      onClose();
    } catch (err: any) {
      const error = err?.error || t("project_settings.templates.toast.error");
      setToast({ type: TOAST_TYPE.ERROR, title: "Error!", message: error });
    }
  };

  return (
    <ModalCore isOpen={isOpen} handleClose={onClose} position={EModalPosition.CENTER} width={EModalWidth.XXL}>
      <form onSubmit={handleSubmit(handleFormSubmit)} className="flex flex-col gap-y-4 p-5">
        <h3 className="text-h4-medium text-secondary">
          {isUpdating ? t("project_settings.templates.edit_template") : t("project_settings.templates.new_template")}
        </h3>

        <div className="space-y-1">
          <Controller
            control={control}
            name="name"
            rules={{ required: t("project_settings.templates.template_name_is_required") }}
            render={({ field: { value, onChange } }) => (
              <Input
                value={value}
                onChange={onChange}
                hasError={!!errors.name}
                placeholder={t("project_settings.templates.template_name_placeholder")}
                className="w-full"
                autoFocus
              />
            )}
          />
          {errors.name && <span className="text-caption-sm-regular text-danger">{errors.name.message}</span>}
        </div>

        <Controller
          control={control}
          name="default_title"
          render={({ field: { value, onChange } }) => (
            <Input
              value={value}
              onChange={onChange}
              placeholder={t("project_settings.templates.default_title_placeholder")}
              className="w-full"
            />
          )}
        />

        <div className="rounded-lg border-[0.5px] border-subtle-1 bg-layer-2">
          <Controller
            control={control}
            name="description_html"
            render={({ field: { value, onChange } }) => (
              <RichTextEditor
                editable
                id="template-description-editor"
                initialValue={value ?? "<p></p>"}
                workspaceSlug={workspaceSlug?.toString() ?? ""}
                workspaceId={workspaceId}
                projectId={projectId}
                onChange={(description_json: object, description_html: string) => {
                  setDescriptionJSON(description_json);
                  onChange(description_html);
                }}
                ref={editorRef}
                placeholder={t("project_settings.templates.description_placeholder")}
                searchMentionCallback={async (payload) =>
                  await workspaceService.searchEntity(workspaceSlug?.toString() ?? "", {
                    ...payload,
                    project_id: projectId,
                  })
                }
                containerClassName="pt-3 min-h-[120px]"
                uploadFile={async (blockId, file) => {
                  const { asset_id } = await uploadEditorAsset({
                    blockId,
                    data: { entity_identifier: "", entity_type: EFileAssetType.ISSUE_DESCRIPTION },
                    file,
                    projectId,
                    workspaceSlug: workspaceSlug?.toString() ?? "",
                  });
                  return asset_id;
                }}
                duplicateFile={async (assetId: string) => {
                  const { asset_id } = await duplicateEditorAsset({
                    assetId,
                    entityType: EFileAssetType.ISSUE_DESCRIPTION,
                    projectId,
                    workspaceSlug: workspaceSlug?.toString() ?? "",
                  });
                  return asset_id;
                }}
              />
            )}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Controller
            control={control}
            name="state_id"
            render={({ field: { value, onChange } }) => (
              <div className="h-7">
                <StateDropdown
                  value={value}
                  onChange={(stateId) => onChange(stateId)}
                  projectId={projectId}
                  buttonVariant="border-with-text"
                  isForWorkItemCreation
                />
              </div>
            )}
          />
          <Controller
            control={control}
            name="priority"
            render={({ field: { value, onChange } }) => (
              <div className="h-7">
                <PriorityDropdown value={value} onChange={(priority) => onChange(priority)} buttonVariant="border-with-text" />
              </div>
            )}
          />
          <Controller
            control={control}
            name="assignee_ids"
            render={({ field: { value, onChange } }) => (
              <div className="h-7">
                <MemberDropdown
                  projectId={projectId}
                  value={value}
                  onChange={(assigneeIds) => onChange(assigneeIds)}
                  buttonVariant={value?.length > 0 ? "transparent-without-text" : "border-with-text"}
                  buttonClassName={value?.length > 0 ? "hover:bg-transparent" : ""}
                  placeholder={t("assignees")}
                  multiple
                />
              </div>
            )}
          />
          <Controller
            control={control}
            name="label_ids"
            render={({ field: { value, onChange } }) => (
              <div className="h-7">
                <IssueLabelSelect
                  value={value}
                  onChange={(labelIds) => onChange(labelIds)}
                  projectId={projectId}
                  createLabelEnabled={false}
                />
              </div>
            )}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" size="sm" onClick={onClose} type="button">
            {t("common.cancel")}
          </Button>
          <Button variant="primary" size="sm" type="submit" loading={isSubmitting} disabled={isSubmitting}>
            {isUpdating ? t("common.update") : t("common.create")}
          </Button>
        </div>
      </form>
    </ModalCore>
  );
});
