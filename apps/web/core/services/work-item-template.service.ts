/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// LEFTEQ fork: Work Item Templates feature.

import { API_BASE_URL } from "@plane/constants";
import type { TIssuePriorities } from "@plane/types";
// services
import { APIService } from "@/services/api.service";

export type TWorkItemTemplate = {
  id: string;
  project_id: string;
  workspace_id: string;
  name: string;
  default_title: string;
  description: object;
  description_html: string;
  priority: TIssuePriorities;
  state: string | null;
  default_labels: string[];
  default_assignees: string[];
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export class WorkItemTemplateService extends APIService {
  constructor() {
    super(API_BASE_URL);
  }

  async getTemplates(workspaceSlug: string, projectId: string): Promise<TWorkItemTemplate[]> {
    return this.get(`/api/workspaces/${workspaceSlug}/projects/${projectId}/work-item-templates/`)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async createTemplate(
    workspaceSlug: string,
    projectId: string,
    data: Partial<TWorkItemTemplate>
  ): Promise<TWorkItemTemplate> {
    return this.post(`/api/workspaces/${workspaceSlug}/projects/${projectId}/work-item-templates/`, data)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async updateTemplate(
    workspaceSlug: string,
    projectId: string,
    templateId: string,
    data: Partial<TWorkItemTemplate>
  ): Promise<TWorkItemTemplate> {
    return this.patch(`/api/workspaces/${workspaceSlug}/projects/${projectId}/work-item-templates/${templateId}/`, data)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async deleteTemplate(workspaceSlug: string, projectId: string, templateId: string): Promise<any> {
    return this.delete(`/api/workspaces/${workspaceSlug}/projects/${projectId}/work-item-templates/${templateId}/`)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }
}
