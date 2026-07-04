# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# LEFTEQ fork: Work Item Templates feature.

# Module imports
from .base import BaseSerializer

from plane.db.models import WorkItemTemplate


class WorkItemTemplateSerializer(BaseSerializer):
    class Meta:
        model = WorkItemTemplate
        fields = [
            "id",
            "project_id",
            "workspace_id",
            "name",
            "default_title",
            "description",
            "description_html",
            "priority",
            "state",
            "default_labels",
            "default_assignees",
            "sort_order",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "workspace",
            "project",
            "created_at",
            "updated_at",
            "sort_order",
        ]
