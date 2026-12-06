"""Portable project scaffolding and structural checks; no media or paid calls."""
import argparse
import json
import math
import shutil
import sys
import uuid
from pathlib import Path, PureWindowsPath
from xmfilm import installation

STAGES = ('brief', 'research', 'script', 'style', 'storyboard', 'assets',
          'production', 'edit', 'review', 'delivery')
ROUTES = ('reference', 'original', 'script', 'edit')
STATUSES = ('pending', 'running', 'review', 'complete', 'blocked', 'stale')


def emit(value):
    print(json.dumps(value, ensure_ascii=False, indent=2))


def initialize(root, name, route):
    root = Path(root).resolve()
    root.mkdir(parents=True, exist_ok=False)
    for folder in ('briefs', 'research', 'scripts', 'style', 'assets',
                   'captions', 'shots', 'engines', 'review', 'deliverables'):
        (root / folder).mkdir()
    project = {
        'schema_version': 1, 'id': str(uuid.uuid4()), 'name': name, 'revision': 1,
        'brief': {'route': route, 'topic': None, 'audience': None, 'platform': None,
                  'language': 'zh-CN', 'target_seconds': 60, 'width': 1080,
                  'height': 1920, 'fps': 30, 'mode': 'collaborative',
                  'editability': 'xmfilm-native'},
        'budget': {'currency': None, 'authorized_limit': None, 'spent': 0},
        'providers': [],
        'stages': [{'id': sid, 'status': 'pending', 'input_revision': None,
                    'outputs': [], 'evidence': []} for sid in STAGES],
        'assets': [], 'segments': [], 'shots': [], 'jobs': [], 'deliverables': []
    }
    (root / 'project.json').write_text(json.dumps(project, ensure_ascii=False, indent=2)
                                      + '\n', encoding='utf-8')
    return {'created': str(root), 'state': 'planning', 'media_generated': False}


def validate(root):
    root = Path(root).resolve()
    errors, warnings = [], []
    try:
        data = json.loads((root / 'project.json').read_text(encoding='utf-8-sig'))
    except (OSError, ValueError) as exc:
        return {'valid': False, 'errors': [str(exc)], 'warnings': []}
    if not isinstance(data, dict):
        return {'valid': False, 'errors': ['project must be an object'], 'warnings': []}

    def number(value, positive=False):
        return (isinstance(value, (int, float)) and not isinstance(value, bool)
                and math.isfinite(value) and (value > 0 if positive else value >= 0))

    def check_path(value, label):
        if not isinstance(value, str) or not value.strip():
            errors.append(f'{label}: expected relative file path')
            return
        path = Path(value.replace('\\', '/'))
        if path.is_absolute() or PureWindowsPath(value).drive:
            errors.append(f'{label}: absolute path is not portable')
            return
        resolved = (root / path).resolve()
        if not resolved.is_relative_to(root):
            errors.append(f'{label}: path escapes project')
        elif not resolved.is_file():
            errors.append(f'{label}: file missing: {value}')

    def entries(key):
        values = data.get(key)
        if not isinstance(values, list):
            errors.append(f'{key}: expected array')
            return []
        if not all(isinstance(x, dict) for x in values):
            errors.append(f'{key}: entries must be objects')
        return [x for x in values if isinstance(x, dict)]

    def ids(values, label):
        seen = set()
        for item in values:
            ident = item.get('id')
            if not isinstance(ident, str) or not ident or ident in seen:
                errors.append(f'{label}: missing or duplicate id {ident!r}')
            else:
                seen.add(ident)
        return seen

    if data.get('schema_version') != 1:
        errors.append('schema_version must be 1')
    for key in ('id', 'name'):
        if not isinstance(data.get(key), str) or not data[key].strip():
            errors.append(f'{key}: required string')
    revision = data.get('revision')
    if not isinstance(revision, int) or isinstance(revision, bool) or revision < 1:
        errors.append('revision must be a positive integer')
    brief = data.get('brief')
    if not isinstance(brief, dict):
        errors.append('brief must be an object')
        brief = {}
    if brief.get('route') not in ROUTES:
        errors.append('unknown brief.route')
    for key in ('target_seconds', 'width', 'height', 'fps'):
        if not number(brief.get(key), positive=True):
            errors.append(f'brief.{key}: expected positive finite number')
    if brief.get('mode') not in ('collaborative', 'automatic'):
        errors.append('unknown brief.mode')
    if brief.get('editability') not in ('timeline', 'native', 'xmfilm-native'):
        errors.append('unknown brief.editability')
    if not brief.get('topic'):
        warnings.append('topic is not yet set; this is a planning project')

    assets, segments, shots, stages = (entries(k) for k in ('assets', 'segments', 'shots', 'stages'))
    asset_ids = ids(assets, 'assets')
    segment_ids = ids(segments, 'segments')
    ids(shots, 'shots')
    stage_ids = ids(stages, 'stages')
    if stage_ids != set(STAGES):
        errors.append('stages must contain each standard stage exactly once')
    for asset in assets:
        check_path(asset.get('path'), 'asset.path')
        if asset.get('rights_status') not in ('user_provided', 'verified', 'pending', 'restricted'):
            errors.append('asset.rights_status is required')
    used_assets = set()
    for shot in shots:
        for field, known in (('asset_ids', asset_ids), ('segment_ids', segment_ids)):
            refs = shot.get(field)
            if not isinstance(refs, list):
                errors.append(f'shot.{field}: expected array')
                continue
            for ref in refs:
                if not isinstance(ref, str) or ref not in known:
                    errors.append(f'shot.{field}: unknown reference {ref!r}')
                elif field == 'asset_ids':
                    used_assets.add(ref)
        for field, positive in (('start_seconds', False), ('duration_seconds', True)):
            if not number(shot.get(field), positive):
                errors.append(f'shot.{field}: invalid time')
        for field in ('source_path', 'render_path'):
            if shot.get(field) is not None:
                check_path(shot[field], f'shot.{field}')
    for stage in stages:
        if stage.get('status') not in STATUSES:
            errors.append('stage.status is unknown')
        for key in ('outputs', 'evidence'):
            values = stage.get(key)
            if not isinstance(values, list):
                errors.append(f'stage.{key}: expected array')
                continue
            for value in values:
                check_path(value, f'stage.{key}')
        if stage.get('status') == 'complete':
            if not stage.get('outputs') or not stage.get('evidence'):
                errors.append(f'stage {stage.get("id")}: completion needs output and evidence')
            if not isinstance(stage.get('input_revision'), int):
                errors.append('complete stage needs input_revision')
            elif isinstance(revision, int) and stage['input_revision'] < revision:
                warnings.append(f'stage {stage.get("id")}: check dependency freshness')
    delivered = any(s.get('id') == 'delivery' and s.get('status') == 'complete' for s in stages)
    deliverables = entries('deliverables')
    if delivered and not deliverables:
        errors.append('completed delivery needs deliverables')
    for item in deliverables:
        check_path(item.get('path'), 'deliverable.path')
        if item.get('verified') is True:
            evidence = item.get('evidence')
            if not isinstance(evidence, list) or not evidence:
                errors.append('verified deliverable needs evidence paths')
            else:
                for path in evidence:
                    check_path(path, 'deliverable.evidence')
        elif delivered:
            errors.append('completed delivery contains unverified deliverable')
    if delivered:
        for asset in assets:
            if asset.get('id') in used_assets and asset.get('rights_status') in ('pending', 'restricted'):
                errors.append(f'used asset not ready for delivery: {asset.get("id")}')
    return {'valid': not errors, 'errors': errors, 'warnings': warnings,
            'scope': 'structure and file existence only; no media or editor verification'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    create = sub.add_parser('init')
    create.add_argument('directory')
    create.add_argument('--name', required=True)
    create.add_argument('--route', choices=ROUTES, default='original')
    check = sub.add_parser('validate')
    check.add_argument('directory')
    sub.add_parser('doctor')
    args = parser.parse_args()
    try:
        if args.command == 'init':
            emit(initialize(args.directory, args.name, args.route))
        elif args.command == 'validate':
            result = validate(args.directory)
            emit(result)
            return 0 if result['valid'] else 1
        else:
            emit({'editor': 'XMfilm', 'installed': str(installation())})
        return 0
    except (OSError, ValueError) as exc:
        emit({'error': str(exc)})
        return 1


if __name__ == '__main__':
    sys.exit(main())
