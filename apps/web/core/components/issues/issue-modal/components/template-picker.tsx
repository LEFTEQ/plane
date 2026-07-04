/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// LEFTEQ fork: Work Item Templates feature.
// Renders a "Use template" dropdown inside the create-work-item modal that prefills the
// react-hook-form values (and the description editor) from a saved work item template.

import { useEffect, type MutableRefObject } from "react";
import { observer } from "mobx-react";
import { useParams } from "next/navigation";
import { useFormContext } from "react-hook-form";
import { LayoutTemplate } from "lucide-react";
// plane imports
import { DEFAULT_WORK_ITEM_FORM_VALUES } from "@plane/constants";
import type { EditorRefApi } from "@plane/editor";
import { useTranslation } from "@plane/i18n";
import type { TIssue } from "@plane/types";
import { CustomSearchSelect } from "@plane/ui";
// hooks
import { useWorkItemTemplate } from "@/hooks/store/use-work-item-template";

type Props = {
  projectId: string;
  editorRef: MutableRefObject<EditorRefApi | null>;
  handleFormChange?: () => void;
};

export const TemplatePicker = observer(function TemplatePicker(props: Props) {
  const { projectId, editorRef, handleFormChange } = props;
  // router
  const { workspaceSlug } = useParams();
  // i18n
  const { t } = useTranslation();
  // form context (provided by the issue modal's FormProvider)
  const { reset } = useFormContext<TIssue>();
  // store hooks
  const { getTemplatesByProjectId, getTemplateById, fetchTemplates } = useWorkItemTemplate();
  // derived values
  const templates = getTemplatesByProjectId(projectId);

  // fetch the project's templates when the modal opens for a project
  useEffect(() => {
    if (workspaceSlug && projectId && !templates) {
      fetchTemplates(workspaceSlug.toString(), projectId).catch(() => {
        // templates are optional; a fetch failure simply hides the picker
      });
    }
  }, [workspaceSlug, projectId, templates, fetchTemplates]);

  // only render when the current project has templates
  if (!templates || templates.length === 0) return null;

  const handleTemplateSelect = (templateId: string) => {
    const template = getTemplateById(templateId);
    if (!template) return;

    const descriptionHTML = template.description_html || "<p></p>";
    reset({
      ...DEFAULT_WORK_ITEM_FORM_VALUES,
      project_id: projectId,
      name: template.default_title || template.name,
      description_html: descriptionHTML,
      priority: template.priority,
      state_id: template.state || "",
      label_ids: template.default_labels ?? [],
      assignee_ids: template.default_assignees ?? [],
    });
    // sync the rich text editor content (react-hook-form reset alone does not update the editor)
    editorRef.current?.setEditorValue(descriptionHTML, true);
    handleFormChange?.();
  };

  const options = templates.map((template) => ({
    value: template.id,
    query: template.name,
    content: template.name,
  }));

  return (
    <CustomSearchSelect
      value={null}
      onChange={handleTemplateSelect}
      options={options}
      customButton={
        <span className="flex items-center gap-1 rounded border-[0.5px] border-subtle px-2 py-1 text-caption-sm-medium text-tertiary hover:bg-layer-2">
          <LayoutTemplate className="size-3.5" />
          {t("common.templates")}
        </span>
      }
      noChevron
    />
  );
});
